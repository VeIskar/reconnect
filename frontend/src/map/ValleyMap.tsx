import {
  Map as MapLibreMap,
  Marker,
  type GeoJSONSource,
  setWorkerUrl,
  type LngLatBoundsLike,
  type PaddingOptions,
  type PositionAnchor,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './valleyMap.css'
// MapLibre 6 looks for its worker next to its own module. Vite moves that module, so the
// worker is named here; `?url` makes the bundler ship the file and hand back its address.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import type { DemoData, IfRebuilt, LonLat, Place } from '../data/contract.ts'
import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import {
  boundsOf,
  damageCollections,
  focusPoints,
  labelledUnobserved,
  midpoint,
  overviewPoints,
  pickedCollection,
  placeDetail,
  sectionTag,
  type Bounds,
} from './mapData.ts'
import {
  DAMAGE_OPACITY,
  LANDING,
  MAP_COLORS,
  PICKED_LAYER,
  PICKED_RIM_OPACITY,
  REBUILT_DASH_LAYER,
  REBUILT_LAYERS,
  SOURCE,
  WARNING_IMAGE,
  damageLayers,
  damageOpacity,
  drawProgress,
  pickedFilter,
  pickedLayer,
  pickedLayers,
  rebuiltDashLayer,
  rebuiltGradients,
  roadLayers,
  roadOpacity,
  signLanding,
  storyStyle,
  valleyStyle,
} from './mapStyle.ts'

setWorkerUrl(workerUrl)

const REVEAL_MS = LANDING.linesMs
const CAMERA_MS = 1100
const UNOBSERVED_LABELS = 3

// The rebuild of the picked section: it starts once the camera is well on its way, so the
// line is drawn while the view settles, and takes a little under a second. Going back to
// "after the flood" is quick: it is a comparison, not an event.
const DRAW_DELAY_MS = 350
const DRAW_MS = 900
const UNDO_MS = 200
// The yellow centre dash of the provisional road is painted once the road is drawn.
const DASH_MS = 220

// Room for what lies over the map: the answer bar along the top, the sample mark in the
// bottom right corner, and place names with their one line of detail running to the right
// of their dots. After a pick the view holds the section, its places and the hospital.
type Margins = Required<PaddingOptions>

const OVERVIEW_PADDING: Margins = { top: 110, bottom: 80, left: 60, right: 230 }
const FOCUS_PADDING: Margins = { top: 110, bottom: 80, left: 60, right: 260 }
const FOCUS_MAX_ZOOM = 13
// What lies over the top of the map (the answer bar) marks itself `data-map-cover="top"`
// next to the map; the camera and the callout keep clear of its bottom edge, plus this gap.
// Without such an element the top padding above stands.
const COVER_GAP = 24
// The callout is placed again this long after the camera stops.
const SETTLE_MS = 80

// Where the callout's plate may stand, in rem from the section, best first. The sign stands
// left of the section, so the plate goes right of it (`west`: the plate's left middle sits
// on the spot), or straight above or below it (`south`, `north`: its bottom or top middle).
type CalloutSpot = { x: number; y: number; edge: 'west' | 'north' | 'south' }

function eastOf(distance: number, degrees: number): CalloutSpot {
  const radians = (degrees * Math.PI) / 180
  return { x: distance * Math.cos(radians), y: distance * Math.sin(radians), edge: 'west' }
}

const CALLOUT_SPOTS: CalloutSpot[] = [
  eastOf(3.5, -30),
  eastOf(3.5, 0),
  eastOf(3.5, 30),
  eastOf(4, -60),
  eastOf(4, 60),
  eastOf(6.5, -20),
  eastOf(6.5, 20),
  eastOf(9, -40),
  eastOf(9, 40),
  eastOf(12, -50),
  eastOf(12, -25),
  eastOf(12, 0),
  eastOf(14, -40),
  { x: 0, y: -2.75, edge: 'south' },
  { x: 0, y: 2.75, edge: 'north' },
  { x: 0, y: -5, edge: 'south' },
  { x: 0, y: 5, edge: 'north' },
]
// The lead starts this far from the section, clear of the provisional road.
const LEAD_GAP = 0.875
const LEAD_SAMPLES = 8
const PLATE_SHIFT = { west: ['0', '-50%'], north: ['-50%', '0'], south: ['-50%', '-100%'] }

function setCalloutSpot(callout: HTMLElement, { x, y, edge }: CalloutSpot) {
  const [shiftX, shiftY] = PLATE_SHIFT[edge]
  callout.style.setProperty('--plate-x', `${x}rem`)
  callout.style.setProperty('--plate-y', `${y}rem`)
  callout.style.setProperty('--plate-shift-x', shiftX)
  callout.style.setProperty('--plate-shift-y', shiftY)
  callout.style.setProperty('--lead-length', `${Math.max(Math.hypot(x, y) - LEAD_GAP, 0)}rem`)
  callout.style.setProperty('--lead-angle', `${Math.atan2(y, x)}rad`)
}

function overlaps(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

function overlapArea(a: DOMRect, b: DOMRect): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return width > 0 && height > 0 ? width * height : 0
}

/**
 * The callout takes the first spot where its plate stays on the free part of the map (not
 * under the answer bar) and covers no place, the hospital, a sign or a label. If no spot is
 * clear, the one that covers least, counting what lies off the free part twice.
 */
function placeCallout(container: HTMLElement, reservedTop: number) {
  const callout = container.querySelector<HTMLElement>('.map-callout')
  const plate = callout?.querySelector<HTMLElement>('.map-callout__plate')
  if (callout === null || callout === undefined || plate === null || plate === undefined) return
  const frame = container.getBoundingClientRect()
  const free = new DOMRect(frame.left, frame.top + reservedTop, frame.width, frame.height - reservedTop)
  const marks = container.querySelectorAll(
    [
      '.map-place__dot',
      '.map-place[data-story="true"] .map-place__text',
      '.map-section',
      '.map-section__tag',
      '.map-section__state',
      '.map-target',
      '.map-unobserved',
    ].join(', '),
  )
  const taken = [...marks].map((mark) => mark.getBoundingClientRect())
  // The lead must not cross a mark either: it is tested at points along its length.
  const anchor = callout.getBoundingClientRect()
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const leadCost = ({ x, y }: CalloutSpot) => {
    const length = Math.hypot(x, y)
    let hits = 0
    for (let step = 0; step <= LEAD_SAMPLES; step += 1) {
      const along = LEAD_GAP + ((length - LEAD_GAP) * step) / LEAD_SAMPLES
      const px = anchor.left + (x / length) * along * rem
      const py = anchor.top + (y / length) * along * rem
      hits += taken.filter((m) => px > m.left && px < m.right && py > m.top && py < m.bottom).length
    }
    return hits * rem * rem * 4
  }
  let best = { spot: CALLOUT_SPOTS[0], cost: Infinity }
  for (const spot of CALLOUT_SPOTS) {
    setCalloutSpot(callout, spot)
    const box = plate.getBoundingClientRect()
    const outside = box.width * box.height - overlapArea(box, free)
    const covered = taken.reduce((sum, mark) => sum + overlapArea(box, mark), 0)
    const cost = 2 * outside + covered + leadCost(spot)
    if (cost === 0) return
    if (cost < best.cost) best = { spot, cost }
  }
  setCalloutSpot(callout, best.spot)
}

/**
 * The tag under a story sign moves above it when it would cover a place (its dot or, for a
 * story place, its label) or the hospital.
 */
function placeSectionTags(container: HTMLElement) {
  const marks = container.querySelectorAll(
    '.map-place__dot, .map-place[data-story="true"] .map-place__text, .map-target',
  )
  const taken = [...marks].map((mark) => mark.getBoundingClientRect())
  for (const tag of container.querySelectorAll<HTMLElement>('.map-section__tag')) {
    tag.dataset.side = 'below'
    const below = tag.getBoundingClientRect()
    if (taken.some((mark) => overlaps(below, mark))) tag.dataset.side = 'above'
  }
}

// The order in which places get room for their names: the story places first (always
// shown, with their line of detail), then places cut off, then places with a longer drive,
// then the rest by residents.
function placePriority(place: HTMLElement, layerOn: boolean): number {
  if (place.dataset.story === 'true') return 0
  if (layerOn && place.dataset.access === 'none') return 1
  if (layerOn && place.dataset.access === 'longer') return 2
  return 3
}

/**
 * Place names give way to each other on a crowded map. In priority order, each place shows
 * its name and line of detail if they fit, else its name alone, else its dot alone: a label
 * fits when it stays on the free part of the map and touches no dot, sign, label or the
 * callout already placed. Story places always show in full.
 */
function declutterPlaces(container: HTMLElement, reservedTop: number, layerOn: boolean) {
  const frame = container.getBoundingClientRect()
  const top = frame.top + reservedTop
  const fixed = container.querySelectorAll(
    [
      '.map-place__dot',
      '.map-section',
      '.map-section__tag',
      '.map-section__state',
      '.map-target',
      '.map-unobserved',
      '.map-callout__plate',
    ].join(', '),
  )
  const taken = [...fixed].map((mark) => mark.getBoundingClientRect())
  const places = [...container.querySelectorAll<HTMLElement>('.map-place')].toSorted(
    (a, b) =>
      placePriority(a, layerOn) - placePriority(b, layerOn) ||
      Number(b.dataset.residents) - Number(a.dataset.residents),
  )
  for (const place of places) {
    const text = place.querySelector<HTMLElement>('.map-place__text')
    if (text === null) continue
    if (place.dataset.story === 'true') {
      place.dataset.label = 'full'
      taken.push(text.getBoundingClientRect())
      continue
    }
    const modes = place.querySelector('.map-place__detail') === null ? ['name'] : ['full', 'name']
    place.dataset.label = 'dot'
    for (const mode of modes) {
      place.dataset.label = mode
      const box = text.getBoundingClientRect()
      const fits =
        box.left >= frame.left &&
        box.right <= frame.right &&
        box.top >= top &&
        box.bottom <= frame.bottom &&
        !taken.some((mark) => overlaps(box, mark))
      if (fits) {
        taken.push(box)
        break
      }
      place.dataset.label = 'dot'
    }
  }
}

/** How far down the map is covered by elements marked `data-map-cover="top"`, or 0. */
function coveredTop(mapElement: HTMLElement): number {
  const covers = mapElement.parentElement?.querySelectorAll('[data-map-cover="top"]') ?? []
  const top = mapElement.getBoundingClientRect().top
  return Math.max(0, ...[...covers].map((cover) => cover.getBoundingClientRect().bottom - top))
}

/** The camera padding, pushed below whatever covers the top of the map. */
function paddingFor(padding: Margins, scale: number, mapElement: HTMLElement | null): Margins {
  const room = scaled(padding, scale)
  const covered = mapElement === null ? 0 : coveredTop(mapElement)
  return covered > 0 ? { ...room, top: Math.max(room.top, covered + COVER_GAP * scale) } : room
}

// The size of the interface text against its 16 px base (index.css lets it grow with the
// window). Everything the map measures in pixels is multiplied by it, so lines, signs and
// margins keep their proportion to the words on a larger screen.
function interfaceScale(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
}

function scaled(padding: Margins, scale: number): Margins {
  return {
    top: padding.top * scale,
    bottom: padding.bottom * scale,
    left: padding.left * scale,
    right: padding.right * scale,
  }
}

// The warning sign of a damaged stretch, drawn here because the style has no sprite to
// fetch one from: a triangle with a red rim, yellow inside for Damaged, white for Possibly
// damaged, on a thin asphalt outline that lifts it off a pale road. Twice the size it is
// shown at, so it stays sharp.
function warningSign(damaged: boolean): ImageData {
  const size = 52
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('this browser cannot draw the warning sign')
  context.beginPath()
  context.moveTo(size / 2, 7)
  context.lineTo(size - 6, size - 9)
  context.lineTo(6, size - 9)
  context.closePath()
  context.lineJoin = 'round'
  context.lineWidth = 12
  context.strokeStyle = MAP_COLORS.ground
  context.stroke()
  context.fillStyle = damaged ? MAP_COLORS.warning : MAP_COLORS.white
  context.fill()
  context.lineWidth = 6
  context.strokeStyle = MAP_COLORS.destroyed
  context.stroke()
  return context.getImageData(0, 0, size, size)
}

export type ValleyMapProps = {
  data: DemoData
  /** In `rank` order. */
  sections: SectionView[]
  layerOn: boolean
  pickedSectionId: string | null
  /** True while the picked section is shown rebuilt (simulated), false for after the flood. */
  restored: boolean
  /** Called once, when the first frame with every road is on screen or the map gave up. */
  onSettled: () => void
}

/** Milliseconds on the clock that animation frames use. */
function clock(): number {
  return performance.now()
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// How far the view may be dragged: the valley plus its own width and height on every side.
function roamingBounds([west, south, east, north]: Bounds): LngLatBoundsLike {
  const width = east - west
  const height = north - south
  return [west - width, south - height, east + width, north + height]
}

type MapMarkerProps = {
  map: MapLibreMap
  at: LonLat
  anchor: PositionAnchor
  /** Markers with a higher level are drawn over the others. */
  level: number
  children: ReactNode
}

// MapLibre keeps the element over its coordinate; React fills it through a portal, so a
// marker is styled and updated like any other part of the screen.
function MapMarker({ map, at, anchor, level, children }: MapMarkerProps) {
  const [element] = useState(() => document.createElement('div'))
  const [lon, lat] = at

  const marker = useRef<Marker | null>(null)

  useEffect(() => {
    const created = new Marker({ element, anchor }).setLngLat([lon, lat]).addTo(map)
    marker.current = created
    return () => {
      marker.current = null
      created.remove()
    }
  }, [map, element, anchor, lon, lat])

  // Every marker is its own stacking context, so the order has to be set on the marker
  // element itself: `map-level-N` in valleyMap.css. The marker stays where it is while its
  // level changes; taking it out of the document and putting it back made the browser draw
  // its text softer than before.
  useEffect(() => {
    marker.current?.addClassName(`map-level-${level}`)
    return () => marker.current?.removeClassName(`map-level-${level}`)
  }, [map, element, anchor, lon, lat, level])

  return createPortal(children, element)
}

type PlaceLabelProps = {
  place: Place
  layerOn: boolean
  /** Behind the story section: always named, with its line of detail. */
  story: boolean
  behindPicked: boolean
  /** The rank of the picked section while it is shown rebuilt and this place lies behind it. */
  rebuiltBehind: number | null
  /** Shown reached again by the simulated rebuild; `order` staggers the rings. */
  rebuilt: boolean
  order: number
}

function PlaceLabel({
  place,
  layerOn,
  story,
  behindPicked,
  rebuiltBehind,
  rebuilt,
  order,
}: PlaceLabelProps) {
  const detail = layerOn ? placeDetail(place, rebuiltBehind) : null
  return (
    <div
      className="map-place"
      data-access={place.access}
      data-story={story}
      data-residents={place.residents}
      data-behind-picked={behindPicked}
      data-rebuilt={rebuilt}
      style={{ '--order': order } as CSSProperties}
    >
      <span className="map-place__dot" />
      <span className="map-place__text">
        <span className="map-place__name">{place.name}</span>
        {detail !== null && <span className="map-place__detail">{detail}</span>}
      </span>
    </div>
  )
}

type CalloutProps = { gain: IfRebuilt }

// What the rebuild gives, large enough for the back of the room, beside the section on a
// lead. Road access back when it brings any, else the shorter drive. Every number is a field
// of the file (if_rebuilt); the word SIMULATED says what it is.
function Callout({ gain }: CalloutProps) {
  const access = gain.residents_access_restored > 0
  return (
    <div className="map-callout">
      <span className="map-callout__lead" />
      <div className="map-callout__plate">
        <span className="map-callout__tag">Simulated</span>
        {access ? (
          <>
            <span className="map-callout__figure">+{whole(gain.residents_access_restored)}</span>
            <span className="map-callout__caption">residents get road access back</span>
          </>
        ) : (
          <>
            <span className="map-callout__figure">{whole(gain.residents_shorter_drive)}</span>
            <span className="map-callout__caption">residents reach the hospital sooner</span>
            <span className="map-callout__figure map-callout__figure--second">
              −{whole(gain.minutes_saved_mean)} min
            </span>
          </>
        )}
      </div>
    </div>
  )
}

/** True when the rebuild gives something to put on the callout. */
function hasGain(gain: IfRebuilt): boolean {
  return gain.residents_access_restored > 0 || gain.residents_shorter_drive > 0
}

export default function ValleyMap({
  data,
  sections,
  layerOn,
  pickedSectionId,
  restored,
  onSettled,
}: ValleyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const cameraOnSection = useRef<string | null>(null)
  const pickedAt = useRef(0)
  const pickSeen = useRef<string | null>(null)
  // The map the effects may still draw on: cleared the moment it is removed, before React
  // has rendered without it, so a pending animation frame never touches a removed map.
  const liveMap = useRef<MapLibreMap | null>(null)
  const scale = useRef(1)
  const settled = useEffectEvent(onSettled)

  const picked = layerOn ? sections.find((view) => view.section.id === pickedSectionId) : undefined
  // One closure carries the screen: the picked section, else the top of the ranking.
  const storyId = picked?.section.id ?? sections[0]?.section.id ?? null
  // The section being shown rebuilt, and the one whose rebuild has finished drawing. A new
  // pick, or a step back to "after the flood", starts the drawing over.
  const rebuilding = picked !== undefined && restored ? picked.section.id : null
  const [drawnFor, setDrawnFor] = useState<string | null>(null)
  if (drawnFor !== null && drawnFor !== rebuilding) setDrawnFor(null)
  const instant = reducedMotion()
  const rebuilt = rebuilding !== null && (drawnFor === rebuilding || instant)

  useEffect(() => {
    const container = containerRef.current
    if (container === null) return

    const overview = boundsOf(overviewPoints(data))
    const size = interfaceScale()
    scale.current = size
    // Without a WebGL context this constructor throws; MapBoundary shows what is left.
    const created = new MapLibreMap({
      container,
      style: valleyStyle(),
      bounds: overview,
      fitBoundsOptions: { padding: paddingFor(OVERVIEW_PADDING, size, container.parentElement) },
      maxBounds: roamingBounds(overview),
      maxZoom: 16,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: false,
      fadeDuration: 0,
      locale: { 'Map.Title': 'Map of the valley roads' },
    })
    created.touchZoomRotate.disableRotation()
    cameraOnSection.current = null

    created.once('load', () => {
      const damage = damageCollections(data.scenario)
      created.addSource(SOURCE.basemap, { type: 'geojson', data: data.basemap })
      created.addSource(SOURCE.unobserved, { type: 'geojson', data: damage.unobserved })
      created.addSource(SOURCE.warnings, { type: 'geojson', data: damage.warnings })
      created.addSource(SOURCE.warningPoints, { type: 'geojson', data: damage.warningPoints })
      created.addSource(SOURCE.sections, { type: 'geojson', data: damage.sections })
      created.addSource(SOURCE.picked, {
        type: 'geojson',
        data: pickedCollection(undefined),
        lineMetrics: true,
      })
      created.addImage(WARNING_IMAGE.damaged, warningSign(true), { pixelRatio: 2 })
      created.addImage(WARNING_IMAGE.possible, warningSign(false), { pixelRatio: 2 })
      const reveal = reducedMotion() ? 0 : REVEAL_MS
      const layers = [
        ...roadLayers(size),
        ...damageLayers(reveal, size),
        pickedLayer(size),
        ...pickedLayers(size),
        rebuiltDashLayer(size),
      ]
      for (const layer of layers) created.addLayer(layer)
      liveMap.current = created
      setMap(created)
      created.once('idle', settled)
    })

    return () => {
      liveMap.current = null
      setMap(null)
      created.remove()
    }
  }, [data])

  // While a section is picked the rest steps back: the roads, the other damage, and (in
  // valleyMap.css) the markers of everything that is not the section or behind it.
  const focused = picked !== undefined
  useEffect(() => {
    if (map === null) return
    const damage = damageOpacity(layerOn, focused)
    for (const [layer, properties] of Object.entries(DAMAGE_OPACITY)) {
      for (const property of properties) map.setPaintProperty(layer, property, damage[layer])
    }
    for (const [layer, opacity] of Object.entries(roadOpacity(focused))) {
      map.setPaintProperty(layer, 'line-opacity', opacity)
    }
  }, [map, layerOn, focused])

  // Only the story section is drawn as a wide red closure; the others are short red strokes.
  useEffect(() => {
    if (map === null) return
    for (const [layer, paint] of Object.entries(storyStyle(storyId, scale.current))) {
      map.setPaintProperty(layer, 'line-width', paint['line-width'])
      if (paint['line-color'] !== undefined) {
        map.setPaintProperty(layer, 'line-color', paint['line-color'])
      }
    }
  }, [map, storyId])

  const pickedId = picked?.section.id ?? null
  useEffect(() => {
    if (map === null) return
    const view = sections.find((candidate) => candidate.section.id === pickedId)
    map.getSource<GeoJSONSource>(SOURCE.picked)?.setData(pickedCollection(view))
  }, [map, sections, pickedId])

  // When the pick last changed: the rebuild waits for the camera after a new pick, not
  // after a toggle back to "rebuilt". Declared before the rebuild, so it runs first.
  useEffect(() => {
    if (pickSeen.current !== pickedId) {
      pickSeen.current = pickedId
      pickedAt.current = clock()
    }
  }, [pickedId])

  // The provisional road is drawn along the section, start to end, over the red closure: its
  // yellow edges and dark body share one front. With reduced motion it is there at once.
  useEffect(() => {
    if (map === null) return
    const setProgress = (progress: number) => {
      if (liveMap.current !== map) return
      for (const [layer, gradient] of Object.entries(rebuiltGradients(progress))) {
        map.setPaintProperty(layer, 'line-gradient', gradient)
      }
    }
    if (rebuilding === null) {
      const undo = { duration: instant ? 0 : UNDO_MS, delay: 0 }
      for (const layer of [...REBUILT_LAYERS, PICKED_LAYER]) {
        map.setPaintProperty(layer, 'line-opacity-transition', undo)
      }
      for (const layer of REBUILT_LAYERS) map.setPaintProperty(layer, 'line-opacity', 0)
      map.setPaintProperty(PICKED_LAYER, 'line-opacity', PICKED_RIM_OPACITY)
      return
    }

    for (const layer of REBUILT_LAYERS) {
      map.setPaintProperty(layer, 'line-opacity-transition', { duration: 0, delay: 0 })
      map.setPaintProperty(layer, 'line-opacity', 1)
    }
    if (instant) {
      setProgress(1)
      map.setPaintProperty(PICKED_LAYER, 'line-opacity-transition', { duration: 0, delay: 0 })
      map.setPaintProperty(PICKED_LAYER, 'line-opacity', 0)
      return
    }

    // Right after a pick the camera is still moving; a toggle on a settled view starts soon.
    const sincePick = clock() - pickedAt.current
    const delay = Math.max(DRAW_DELAY_MS - sincePick, 60)
    setProgress(0)
    map.setPaintProperty(PICKED_LAYER, 'line-opacity-transition', { duration: DRAW_MS, delay })
    map.setPaintProperty(PICKED_LAYER, 'line-opacity', 0)

    let frame = 0
    const start = clock() + delay
    const tick = (now: number) => {
      if (liveMap.current !== map) return
      const progress = drawProgress(now - start, DRAW_MS)
      setProgress(progress)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else setDrawnFor(rebuilding)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [map, rebuilding, instant])

  // Once the road is there, its centre dash is painted: the mark of a temporary road.
  useEffect(() => {
    if (map === null) return
    const duration = rebuilt && !instant ? DASH_MS : 0
    map.setPaintProperty(REBUILT_DASH_LAYER, 'line-opacity-transition', { duration, delay: 0 })
    map.setPaintProperty(REBUILT_DASH_LAYER, 'line-opacity', rebuilt ? 1 : 0)
  }, [map, rebuilt, instant])

  useEffect(() => {
    if (map === null) return
    map.setFilter(PICKED_LAYER, pickedFilter(pickedSectionId))
    map.setFilter(REBUILT_DASH_LAYER, pickedFilter(pickedSectionId))
  }, [map, pickedSectionId])

  useEffect(() => {
    if (map === null) return
    // The camera moves only when the pick changes, never on the first frame: the view the
    // map opened with is already the overview.
    if (cameraOnSection.current === pickedSectionId) return
    cameraOnSection.current = pickedSectionId
    const target = sections.find((view) => view.section.id === pickedSectionId)
    const mapElement = containerRef.current?.parentElement ?? null
    if (target === undefined) {
      map.fitBounds(boundsOf(overviewPoints(data)), {
        padding: paddingFor(OVERVIEW_PADDING, scale.current, mapElement),
        duration: CAMERA_MS,
      })
    } else {
      const hospital: LonLat = [data.scenario.target.lon, data.scenario.target.lat]
      map.fitBounds(boundsOf(focusPoints(target, hospital)), {
        padding: paddingFor(FOCUS_PADDING, scale.current, mapElement),
        maxZoom: FOCUS_MAX_ZOOM,
        duration: CAMERA_MS,
      })
    }
  }, [map, data, sections, pickedSectionId])

  // The callout and then the place names are placed once the markers have their size, a
  // moment after every camera move and whenever the marks on the map change.
  const place = useEffectEvent(() => {
    const container = containerRef.current?.parentElement
    if (!(container instanceof HTMLElement)) return
    const reservedTop = Math.max(
      coveredTop(container),
      scaled(FOCUS_PADDING, scale.current).top - COVER_GAP * scale.current,
    )
    for (const story of container.querySelectorAll<HTMLElement>('.map-place[data-story="true"]')) {
      story.dataset.label = 'full'
    }
    placeSectionTags(container)
    placeCallout(container, reservedTop)
    declutterPlaces(container, coveredTop(container), layerOn)
  })
  useEffect(() => {
    if (map === null) return
    let timer = 0
    const run = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => place(), SETTLE_MS)
    }
    map.on('moveend', run)
    map.on('resize', run)
    return () => {
      clearTimeout(timer)
      map.off('moveend', run)
      map.off('resize', run)
    }
  }, [map])
  useEffect(() => {
    if (map === null) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => place())
    })
    return () => cancelAnimationFrame(frame)
  }, [map, layerOn, pickedSectionId, restored, rebuilt])

  const { scenario } = data
  const landing = signLanding(sections.length)
  const behind = picked?.places.map((one) => one.id) ?? []
  const storyView = sections.find((view) => view.section.id === storyId)
  const storyPlaces = layerOn ? (storyView?.places.map((one) => one.id) ?? []) : []
  const gain = picked?.section.if_rebuilt
  // The callout says SIMULATED itself, so while it shows the sign carries no tag of its own.
  const callout = rebuilt && gain !== undefined && hasGain(gain) ? gain : null

  return (
    <div
      className="valley-map"
      data-layer={layerOn ? 'on' : 'off'}
      data-picked={focused}
      data-restored={rebuilding !== null}
      style={{ '--land-end': `${landing.endMs}ms` } as CSSProperties}
    >
      <div ref={containerRef} className="valley-map__canvas" />
      {map !== null && (
        <>
          {scenario.places.map((one) => (
            <MapMarker
              key={one.id}
              map={map}
              at={[one.lon, one.lat]}
              anchor="top-left"
              level={behind.includes(one.id) ? 4 : 1}
            >
              <PlaceLabel
                place={one}
                layerOn={layerOn}
                story={storyPlaces.includes(one.id)}
                behindPicked={behind.includes(one.id)}
                rebuiltBehind={
                  rebuilt && picked !== undefined && behind.includes(one.id)
                    ? picked.section.rank
                    : null
                }
                rebuilt={rebuilt && behind.includes(one.id)}
                order={Math.max(behind.indexOf(one.id), 0)}
              />
            </MapMarker>
          ))}
          {layerOn &&
            labelledUnobserved(scenario, UNOBSERVED_LABELS).map((road) => (
              <MapMarker
                key={road.id}
                map={map}
                at={midpoint(road.geometry)}
                anchor="bottom"
                level={2}
              >
                <div className="map-unobserved">{road.label}</div>
              </MapMarker>
            ))}
          {layerOn &&
            sections.map(({ section }, position) => {
              const isPicked = section.id === pickedSectionId
              const isStory = section.id === storyId
              const isRebuilt = rebuilt && isPicked
              // A section that gives nothing when rebuilt is a red stroke on the road only,
              // until it is picked: dozens of numbered signs would bury the one that matters.
              if (!isStory && !isPicked && !hasGain(section.if_rebuilt)) return null
              return (
                <MapMarker
                  key={section.id}
                  map={map}
                  at={midpoint(section.geometry)}
                  anchor="right"
                  level={isPicked ? 6 : isStory ? 5 : 3}
                >
                  <div
                    className="map-section"
                    data-story={isStory}
                    data-picked={isPicked}
                    data-rebuilt={isRebuilt}
                    style={{ '--land': `${landing.delays[position]}ms` } as CSSProperties}
                  >
                    <span className="map-section__badge">
                      {isRebuilt && (
                        <svg className="map-section__check" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      )}
                      <span className="map-section__rank">{section.rank}</span>
                    </span>
                    <span className="map-section__lead" />
                    {isStory && !isRebuilt && (
                      <span className="map-section__tag">{sectionTag(section.name)}</span>
                    )}
                    {isRebuilt && callout === null && (
                      <span className="map-section__state">Simulated · rebuilt</span>
                    )}
                  </div>
                </MapMarker>
              )
            })}
          {picked !== undefined && callout !== null && (
            <MapMarker map={map} at={midpoint(picked.section.geometry)} anchor="center" level={6}>
              <Callout gain={callout} />
            </MapMarker>
          )}
          <MapMarker
            map={map}
            at={[scenario.target.lon, scenario.target.lat]}
            anchor="left"
            level={5}
          >
            <div className="map-target">
              <span className="map-target__sign" aria-hidden="true">
                H
              </span>
              <span className="map-target__name">{scenario.target.name}</span>
            </div>
          </MapMarker>
        </>
      )}
    </div>
  )
}
