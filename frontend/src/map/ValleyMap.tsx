import {
  Map as MapLibreMap,
  Marker,
  ScaleControl,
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
  type KeyboardEvent,
  type PointerEvent,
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
  roadLabels,
  type Bounds,
} from './mapData.ts'
import {
  DAMAGE_OPACITY,
  LABELLED_ROADS,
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
  valleyStyle,
} from './mapStyle.ts'

setWorkerUrl(workerUrl)

const REVEAL_MS = LANDING.linesMs
const CAMERA_MS = 1100
const UNOBSERVED_LABELS = 3
const ROAD_LABELS = 6
// What a road name must not cover: other roads, and the damage once it is drawn. A name
// may cross a dashed track, as on a printed map. The unobserved road is not listed: it lies
// on a basemap road, which is.
const ROAD_FILL_LAYERS = ['roads-mid', 'roads-tertiary', 'roads-major']
const DAMAGE_MARK_LAYERS = [
  'warnings-line',
  'warnings-line-possible',
  'warning-marks',
  'sections-line',
]

// The rebuild of the picked section: it starts once the camera is well on its way, so the
// line is drawn while the view settles, and takes a little under a second. Going back to
// "after the flood" is quick: it is a comparison, not an event.
const DRAW_DELAY_MS = 350
const DRAW_MS = 900
const UNDO_MS = 200
// The yellow centre dash of the provisional road is painted once the road is drawn.
const DASH_MS = 220

// Room for what lies over the map. The overview: the mode pill top right, the legend along
// the bottom left, the sample mark and the scale bar bottom right, place names running to
// the right of their dots. The focus: the recovery card covers the top left, so the picked
// section and its places are kept to the right of it, with room for their names.
type Margins = Required<PaddingOptions>

const OVERVIEW_PADDING: Margins = { top: 70, bottom: 170, left: 60, right: 170 }
const FOCUS_PADDING: Margins = { top: 90, bottom: 230, left: 440, right: 270 }
// Close enough that the provisional road on the picked section reads as a road (a section
// of a few hundred metres is about 45 px here), far enough to keep the roads around it.
const FOCUS_MAX_ZOOM = 13
// The recovery card covers the left of the map while a section is picked; no road name or
// callout is shown under it. The mode pill sits along the top right.
const CARD_WIDTH = 430
const PILL_HEIGHT = 70
// Road names and the callout are placed again this long after the camera stops.
const SETTLE_MS = 80

// The compare slider: the divider comes to rest through the picked section (kept within
// these bounds), sweeping in once from near the right edge.
const SPLIT_REST_MIN = 25
const SPLIT_REST_MAX = 75
const SPLIT_SWEEP_FROM = 90
const SPLIT_SWEEP_MS = 700
const SPLIT_STEP = 5

function overlaps(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

/**
 * Road names give way to everything else. Each road offers a few spots along it, best
 * first; its name is shown at the first spot where it touches no place, sign, label, earlier
 * name or the recovery card, and nowhere if there is none. A rotated name is tested as a row
 * of small squares along its line, not as its whole bounding box.
 */
function declutterRoadNames(
  map: MapLibreMap,
  container: HTMLElement,
  reservedLeft: number,
  drawn: string[],
) {
  const canvas = map.getContainer().getBoundingClientRect()
  // A name lies beside its road, never over a road (its own included, where it bends) or a
  // drawn mark of damage.
  const onCanvas = (square: DOMRect) =>
    map.queryRenderedFeatures(
      [
        [square.left - canvas.left, square.top - canvas.top],
        [square.right - canvas.left, square.bottom - canvas.top],
      ],
      { layers: drawn },
    ).length > 0
  const marks = container.querySelectorAll(
    '.map-place, .map-section, .map-section__state, .map-target, .map-unobserved, .map-callout__plate',
  )
  const taken = [...marks].map((mark) => mark.getBoundingClientRect())
  const frame = container.getBoundingClientRect()
  const placed = new Set<string>()
  for (const label of container.querySelectorAll<HTMLElement>('.map-road')) {
    const road = label.dataset.road ?? ''
    if (placed.has(road)) {
      label.dataset.shown = 'false'
      continue
    }
    const text = label.querySelector<HTMLElement>('.map-road__name')
    if (text === null) continue
    const box = text.getBoundingClientRect()
    const angle = (Number(label.dataset.angle) * Math.PI) / 180
    const [width, height] = [text.offsetWidth, text.offsetHeight]
    const [cx, cy] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2]
    const count = Math.max(Math.ceil(width / height), 1)
    const squares = Array.from({ length: count }, (_, index) => {
      const along = (index + 0.5) * (width / count) - width / 2
      const x = cx + along * Math.cos(angle) - height / 2
      const y = cy + along * Math.sin(angle) - height / 2
      return new DOMRect(x, y, height, height)
    })
    const clear =
      box.left >= frame.left + reservedLeft &&
      box.right <= frame.right &&
      box.top >= frame.top &&
      box.bottom <= frame.bottom &&
      !squares.some((square) => taken.some((mark) => overlaps(square, mark))) &&
      !squares.some(onCanvas)
    label.dataset.shown = String(clear)
    if (clear) {
      taken.push(...squares)
      placed.add(road)
    }
  }
}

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
  { x: 0, y: -2.75, edge: 'south' },
  { x: 0, y: 2.75, edge: 'north' },
]
// The lead starts this far from the section, clear of the provisional road.
const LEAD_GAP = 0.875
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

function overlapArea(a: DOMRect, b: DOMRect): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return width > 0 && height > 0 ? width * height : 0
}

/**
 * The callout takes the first spot where its plate stays on the free part of the map (not
 * under the recovery card or the mode pill) and covers no place, sign or label. If no spot
 * is clear, the one that covers least, counting what lies off the free part twice.
 */
function placeCallout(container: HTMLElement, reservedLeft: number, reservedTop: number) {
  const callout = container.querySelector<HTMLElement>('.map-callout')
  const plate = callout?.querySelector<HTMLElement>('.map-callout__plate')
  if (callout === null || callout === undefined || plate === null || plate === undefined) return
  const frame = container.getBoundingClientRect()
  const free = new DOMRect(
    frame.left + reservedLeft,
    frame.top + reservedTop,
    frame.width - reservedLeft,
    frame.height - reservedTop,
  )
  const marks = container.querySelectorAll(
    '.map-place, .map-section, .map-section__state, .map-target, .map-unobserved',
  )
  const taken = [...marks].map((mark) => mark.getBoundingClientRect())
  let best = { spot: CALLOUT_SPOTS[0], cost: Infinity }
  for (const spot of CALLOUT_SPOTS) {
    setCalloutSpot(callout, spot)
    const box = plate.getBoundingClientRect()
    const outside = box.width * box.height - overlapArea(box, free)
    const cost = 2 * outside + taken.reduce((sum, mark) => sum + overlapArea(box, mark), 0)
    if (cost === 0) return
    if (cost < best.cost) best = { spot, cost }
  }
  setCalloutSpot(callout, best.spot)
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
  /**
   * Before and after side by side: after the flood on the left of a divider, rebuilt
   * (simulated) on the right. Only with a section picked; while on, `restored` is ignored.
   */
  compare?: boolean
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
  behindPicked: boolean
  /** Shown reached again by the simulated rebuild; `order` staggers the rings. */
  rebuilt: boolean
  order: number
}

function PlaceLabel({ place, behindPicked, rebuilt, order }: PlaceLabelProps) {
  return (
    <div
      className="map-place"
      data-access={place.access}
      data-behind-picked={behindPicked}
      data-rebuilt={rebuilt}
      style={{ '--order': order } as CSSProperties}
    >
      <span className="map-place__dot" />
      <span className="map-place__text">
        <span className="map-place__name">{place.name}</span>
        {behindPicked && (
          <span className="map-place__detail">
            {whole(place.residents)} estimated residents
            <br />
            {place.minutes_after === null
              ? `No road access now, ${place.minutes_before} min before the flood`
              : `${place.minutes_after} min now, ${place.minutes_before} min before the flood`}
          </span>
        )}
      </span>
    </div>
  )
}

type RoadNameProps = {
  road: string
  name: string
  angle: number
  /** 1 above the road (as the text reads), -1 below it. */
  side: 1 | -1
}

// A road's own name from the basemap at one spot along it, turned along the road. Hidden
// until declutterRoadNames has chosen this spot for it.
function RoadName({ road, name, angle, side }: RoadNameProps) {
  return (
    <div
      className="map-road"
      data-road={road}
      data-angle={angle}
      style={{ '--angle': `${angle}deg`, '--side': side } as CSSProperties}
    >
      <span className="map-road__name">{name}</span>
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

type MapViewProps = {
  data: DemoData
  sections: SectionView[]
  layerOn: boolean
  pickedSectionId: string | null
  restored: boolean
  /**
   * The base map this one lies over and follows, or null for the base map itself. A map
   * that follows is still: no camera of its own, no pointer, no animation, end states only.
   */
  follow: MapLibreMap | null
  onMap?: (map: MapLibreMap | null) => void
  onSettled?: () => void
  /** Called when a map that follows could not be made (no second WebGL context). */
  onFailed?: () => void
}

// One MapLibre map with its markers. The screen has one; the compare slider lays a second,
// still one over it.
function MapView({
  data,
  sections,
  layerOn,
  pickedSectionId,
  restored,
  follow,
  onMap,
  onSettled,
  onFailed,
}: MapViewProps) {
  const still = follow !== null
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const cameraOnSection = useRef<string | null>(null)
  const pickedAt = useRef(0)
  const pickSeen = useRef<string | null>(null)
  // The map the effects may still draw on: cleared the moment it is removed, before React
  // has rendered without it, so a pending animation frame never touches a removed map.
  const liveMap = useRef<MapLibreMap | null>(null)
  const scale = useRef(1)
  const settled = useEffectEvent(() => onSettled?.())
  const reportMap = useEffectEvent((created: MapLibreMap | null) => onMap?.(created))
  const failed = useEffectEvent(() => onFailed?.())
  // The camera and settings of the base map when this one was made: a map that follows
  // starts where the base map is.
  const startFrom = useRef(follow)

  const picked = layerOn ? sections.find((view) => view.section.id === pickedSectionId) : undefined
  // The section being shown rebuilt, and the one whose rebuild has finished drawing. A new
  // pick, or a step back to "after the flood", starts the drawing over.
  const rebuilding = picked !== undefined && restored ? picked.section.id : null
  const [drawnFor, setDrawnFor] = useState<string | null>(null)
  if (drawnFor !== null && drawnFor !== rebuilding) setDrawnFor(null)
  const instant = still || reducedMotion()
  const rebuilt = rebuilding !== null && (drawnFor === rebuilding || instant)

  useEffect(() => {
    const container = containerRef.current
    if (container === null) return

    const overview = boundsOf(overviewPoints(data))
    const size = interfaceScale()
    scale.current = size
    const base = startFrom.current
    const shared = {
      container,
      style: valleyStyle(),
      maxZoom: 16,
      attributionControl: false as const,
      renderWorldCopies: false,
      fadeDuration: 0,
    }
    let created: MapLibreMap
    if (base === null) {
      // Without a WebGL context this constructor throws; MapBoundary shows what is left.
      created = new MapLibreMap({
        ...shared,
        bounds: overview,
        fitBoundsOptions: { padding: scaled(OVERVIEW_PADDING, size) },
        maxBounds: roamingBounds(overview),
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        locale: { 'Map.Title': 'Map of the valley roads' },
      })
      created.touchZoomRotate.disableRotation()
    } else {
      // A second map that cannot start takes only the compare view with it, not the map.
      try {
        created = new MapLibreMap({
          ...shared,
          interactive: false,
          center: base.getCenter(),
          zoom: base.getZoom(),
        })
      } catch {
        failed()
        return
      }
    }
    created.addControl(new ScaleControl({ maxWidth: 110 * size, unit: 'metric' }), 'bottom-right')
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
      const reveal = base !== null || reducedMotion() ? 0 : REVEAL_MS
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
      reportMap(created)
      if (base === null) created.once('idle', settled)
    })

    return () => {
      liveMap.current = null
      setMap(null)
      reportMap(null)
      created.remove()
    }
  }, [data])

  // A map that follows takes the base map's camera on every frame it moves.
  useEffect(() => {
    if (map === null || follow === null) return
    const sync = () => {
      map.jumpTo({
        center: follow.getCenter(),
        zoom: follow.getZoom(),
        bearing: follow.getBearing(),
        pitch: follow.getPitch(),
        padding: follow.getPadding(),
      })
    }
    sync()
    follow.on('move', sync)
    return () => {
      follow.off('move', sync)
    }
  }, [map, follow])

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
    if (map === null || still) return
    // The camera moves only when the pick changes, never on the first frame: the view the
    // map opened with is already the overview.
    if (cameraOnSection.current === pickedSectionId) return
    cameraOnSection.current = pickedSectionId
    const target = sections.find((view) => view.section.id === pickedSectionId)
    if (target === undefined) {
      map.fitBounds(boundsOf(overviewPoints(data)), {
        padding: scaled(OVERVIEW_PADDING, scale.current),
        duration: CAMERA_MS,
      })
    } else {
      map.fitBounds(boundsOf(focusPoints(target)), {
        padding: scaled(FOCUS_PADDING, scale.current),
        maxZoom: FOCUS_MAX_ZOOM,
        duration: CAMERA_MS,
      })
    }
  }, [map, data, sections, pickedSectionId, still])

  // The callout and the road names are placed once the markers have their size, a moment
  // after every camera move and whenever the marks on the map change.
  const declutter = useEffectEvent(() => {
    const container = containerRef.current?.parentElement
    if (map === null || !(container instanceof HTMLElement)) return
    const reservedLeft = focused ? CARD_WIDTH * scale.current : 0
    placeCallout(container, reservedLeft, PILL_HEIGHT * scale.current)
    const drawn = [
      ...ROAD_FILL_LAYERS,
      ...(layerOn ? DAMAGE_MARK_LAYERS : []),
      ...(focused ? [PICKED_LAYER, 'picked-rebuilt-casing'] : []),
    ]
    declutterRoadNames(map, container, reservedLeft, drawn)
  })
  useEffect(() => {
    if (map === null) return
    let timer = 0
    const run = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => declutter(), SETTLE_MS)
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
      frame = requestAnimationFrame(() => declutter())
    })
    return () => cancelAnimationFrame(frame)
  }, [map, layerOn, pickedSectionId, restored, rebuilt])

  const { scenario } = data
  const landing = signLanding(sections.length)
  const gain = picked?.section.if_rebuilt
  // The callout says SIMULATED itself, so while it shows the sign carries no tag of its own.
  const callout = !still && rebuilt && gain !== undefined && hasGain(gain) ? gain : null
  const behind = picked?.places.map((place) => place.id) ?? []
  const roads = roadLabels(
    data.basemap,
    [...(focused ? LABELLED_ROADS.focus : LABELLED_ROADS.overview)],
    ROAD_LABELS,
  )

  return (
    <div className="valley-map__view" data-still={still} data-ready={map !== null}>
      <div ref={containerRef} className="valley-map__canvas" />
      {map !== null && (
        <>
          {roads.flatMap((road) =>
            road.spots.flatMap((spot, index) =>
              ([1, -1] as const).map((side) => (
                <MapMarker
                  key={`${road.id}-${index}-${side}`}
                  map={map}
                  at={spot.at}
                  anchor="center"
                  level={1}
                >
                  <RoadName road={road.id} name={road.name} angle={spot.angle} side={side} />
                </MapMarker>
              )),
            ),
          )}
          {scenario.places.map((place) => (
            <MapMarker
              key={place.id}
              map={map}
              at={[place.lon, place.lat]}
              anchor="top-left"
              level={behind.includes(place.id) ? 4 : 1}
            >
              <PlaceLabel
                place={place}
                behindPicked={behind.includes(place.id)}
                rebuilt={rebuilt && behind.includes(place.id)}
                order={Math.max(behind.indexOf(place.id), 0)}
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
                <div className="map-unobserved">{road.label}, assumed open</div>
              </MapMarker>
            ))}
          {layerOn &&
            sections.map(({ section }, position) => (
              <MapMarker
                key={section.id}
                map={map}
                at={midpoint(section.geometry)}
                anchor="right"
                level={section.id === pickedSectionId ? 6 : 3}
              >
                <div
                  className="map-section"
                  data-picked={section.id === pickedSectionId}
                  data-rebuilt={rebuilt && section.id === pickedSectionId}
                  style={{ '--land': `${landing.delays[position]}ms` } as CSSProperties}
                >
                  <span className="map-section__badge">
                    <span className="map-section__rank">{section.rank}</span>
                  </span>
                  <span className="map-section__lead" />
                  {rebuilt && section.id === pickedSectionId && callout === null && (
                    <span className="map-section__state">Simulated · rebuilt</span>
                  )}
                </div>
              </MapMarker>
            ))}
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

type CompareProps = Omit<ValleyMapProps, 'compare' | 'onSettled' | 'restored'> & {
  base: MapLibreMap
}

function clampSplit(value: number, low = 0, high = 100): number {
  return Math.min(Math.max(value, low), high)
}

// The rebuilt (simulated) map over the base map, cut at a divider the user drags: after the
// flood on the left, rebuilt on the right. On entering, once the camera has settled, the
// divider sweeps in from the right and comes to rest through the picked section, so the
// section shows both of its states. It is measured once, not on every move.
function Compare({ base, ...view }: CompareProps) {
  const [split, setSplit] = useState(SPLIT_SWEEP_FROM)
  const [failed, setFailed] = useState(false)
  const frameRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const pickedView = view.sections.find((one) => one.section.id === view.pickedSectionId)
  const [lon, lat] = pickedView === undefined ? [0, 0] : midpoint(pickedView.section.geometry)

  useEffect(() => {
    let frame = 0
    let cancelled = false
    const sweep = () => {
      if (cancelled || dragging.current) return
      const width = base.getContainer().clientWidth
      const rest =
        width > 0
          ? clampSplit((base.project([lon, lat]).x / width) * 100, SPLIT_REST_MIN, SPLIT_REST_MAX)
          : 50
      if (reducedMotion()) {
        setSplit(rest)
        return
      }
      const start = clock()
      const tick = (now: number) => {
        if (cancelled || dragging.current) return
        const progress = drawProgress(now - start, SPLIT_SWEEP_MS)
        setSplit(SPLIT_SWEEP_FROM + (rest - SPLIT_SWEEP_FROM) * progress)
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    if (base.isMoving()) base.once('moveend', sweep)
    else sweep()
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      base.off('moveend', sweep)
    }
  }, [base, lon, lat])

  const moveTo = (clientX: number) => {
    const box = frameRef.current?.getBoundingClientRect()
    if (box === undefined || box.width === 0) return
    setSplit(clampSplit(((clientX - box.left) / box.width) * 100))
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    moveTo(event.clientX)
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(event.clientX)
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = false
    event.currentTarget.releasePointerCapture(event.pointerId)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next: Record<string, number> = {
      ArrowLeft: split - SPLIT_STEP,
      ArrowDown: split - SPLIT_STEP,
      ArrowRight: split + SPLIT_STEP,
      ArrowUp: split + SPLIT_STEP,
      Home: 0,
      End: 100,
    }
    if (!(event.key in next)) return
    event.preventDefault()
    dragging.current = true
    setSplit(clampSplit(Math.round(next[event.key])))
  }

  if (failed) return null
  return (
    <>
      <div className="valley-map__compare" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
        <MapView {...view} restored follow={base} onFailed={() => setFailed(true)} />
      </div>
      <div
        ref={frameRef}
        className="map-compare"
        style={{ '--split': `${split}%` } as CSSProperties}
      >
        <div className="map-compare__side map-compare__side--before">
          <p className="map-compare__label">After the flood</p>
        </div>
        <div className="map-compare__side map-compare__side--after">
          <p className="map-compare__label map-compare__label--after">Rebuilt · simulated</p>
        </div>
        <div className="map-compare__divider" />
        <div
          className="map-compare__handle"
          role="slider"
          tabIndex={0}
          aria-label="Compare after the flood and rebuilt"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(split)}
          aria-valuetext={`${Math.round(100 - split)} % of the map shows the rebuilt section`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        />
      </div>
    </>
  )
}

export default function ValleyMap({
  data,
  sections,
  layerOn,
  pickedSectionId,
  restored,
  compare = false,
  onSettled,
}: ValleyMapProps) {
  const [base, setBase] = useState<MapLibreMap | null>(null)
  const picked = layerOn ? sections.find((view) => view.section.id === pickedSectionId) : undefined
  const comparing = compare && picked !== undefined
  const shownRestored = restored && !comparing
  const view = { data, sections, layerOn, pickedSectionId }

  return (
    <div
      className="valley-map"
      data-layer={layerOn ? 'on' : 'off'}
      data-picked={picked !== undefined}
      data-restored={picked !== undefined && shownRestored}
      data-compare={comparing}
      style={{ '--land-end': `${signLanding(sections.length).endMs}ms` } as CSSProperties}
    >
      <MapView {...view} restored={shownRestored} follow={null} onMap={setBase} onSettled={onSettled} />
      {comparing && base !== null && <Compare key={picked.section.id} base={base} {...view} />}
    </div>
  )
}
