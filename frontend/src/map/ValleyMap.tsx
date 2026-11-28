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
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import type { DemoData, IfRebuilt, LonLat, Place, Section } from '../data/contract.ts'
import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import type { HelpMapLayer } from '../help/types.ts'
import { helpLabel, helpPoints, type HelpLabel } from './helpLayer.ts'
import {
  boundsOf,
  coveredBottom,
  damageCollections,
  hasGain,
  labelledUnobserved,
  midpoint,
  overviewPoints,
  placeDetail,
  rebuiltNote,
  roadBack,
  sectionBadge,
  sectionCollection,
  sectionTag,
  storyPoints,
  type Bounds,
  type RebuiltNote,
} from './mapData.ts'
import {
  DAMAGE_OPACITY,
  DONE_LAYERS,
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
  pickedLayer,
  pickedLayers,
  rebuiltDashLayer,
  rebuiltGradients,
  roadLayers,
  roadOpacity,
  signLanding,
  storyFilter,
  storyStyle,
  valleyStyle,
} from './mapStyle.ts'

setWorkerUrl(workerUrl)

const REVEAL_MS = LANDING.linesMs
const CAMERA_MS = 1100
const UNOBSERVED_LABELS = 3

// The rebuild of the story: it starts once the camera is well on its way, so the roads are
// drawn while the view settles, one section after the other, each a little under a second
// alone and all of them within DRAW_ALL_MS. Going back to "after the flood" is quick: it is
// a comparison, not an event.
const DRAW_DELAY_MS = 350
const DRAW_MS = 900
const DRAW_ALL_MS = 1600
const DRAW_MIN_MS = 150
const UNDO_MS = 200

// The compare slider: the divider comes to rest left of every story section and place if
// it can (else through the middle of the story), kept within these bounds, sweeping in once
// from near the right edge.
const SPLIT_REST_MIN = 20
const SPLIT_REST_MAX = 80
const SPLIT_SWEEP_FROM = 90
const SPLIT_SWEEP_MS = 700
const SPLIT_STEP = 5
// Room (px at scale 1) right of the divider that the rebuilt side keeps free for the handle.
const HANDLE_ROOM = 32
// The divider rests this far (px at scale 1) left of the leftmost story mark: clear of the
// sign, which stands left of its section on a lead.
const SPLIT_MARGIN = 88
// ...and this far (px at scale 1) left of the leftmost story sign as drawn.
const SPLIT_SIGN_GAP = 16

// Room for what lies over the map: the answer bar along the top, the sample mark in the
// bottom right corner, and place names with their one line of detail running to the right
// of their dots. After a pick the view holds the section, its places and the hospital.
type Margins = Required<PaddingOptions>

const OVERVIEW_PADDING: Margins = { top: 110, bottom: 80, left: 60, right: 230 }
const FOCUS_PADDING: Margins = { top: 110, bottom: 80, left: 60, right: 260 }
const FOCUS_MAX_ZOOM = 13
// A refit after the band or the map changed size: quick, it only corrects the margin.
const REFIT_MS = 300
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
// A story with more sections than this signs only its first and those that give something.
const SIGNED_STORY_MAX = 5
// help mode: a scope with more places than this keeps only the names of the places cut off
// whatever happens; the others give way (name alone, or their ringed dot) where names collide.
const HELP_NAMED_MAX = 5
// How far, in rem, a sign moves out along its lead to clear another sign, and how often.
const FAN_STEP_REM = 2.25
const FAN_STEPS = 3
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
function placeCallout(container: HTMLElement, reservedTop: number, reservedLeft: number, reservedBottom = 0) {
  const callout = container.querySelector<HTMLElement>('.map-callout')
  const plate = callout?.querySelector<HTMLElement>('.map-callout__plate')
  if (callout === null || callout === undefined || plate === null || plate === undefined) return
  const frame = container.getBoundingClientRect()
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  // The free part of the map: below the cover, clear of the bottom edge by a little.
  const free = new DOMRect(
    frame.left + reservedLeft,
    frame.top + reservedTop,
    frame.width - reservedLeft,
    frame.height - reservedTop - reservedBottom - rem,
  )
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
  // No spot is fully free: the plate is moved, with its lead, just far enough to lie on the
  // free part of the map.
  setCalloutSpot(callout, best.spot)
  const box = plate.getBoundingClientRect()
  const dx = Math.max(free.left - box.left, 0) + Math.min(free.right - box.right, 0)
  const dy = Math.max(free.top - box.top, 0) + Math.min(free.bottom - box.bottom, 0)
  if (dx !== 0 || dy !== 0) {
    setCalloutSpot(callout, { ...best.spot, x: best.spot.x + dx / rem, y: best.spot.y + dy / rem })
  }
}

/**
 * The tag under a story sign moves above it when it would cover a place (its dot or, for a
 * story place, its label) or the hospital.
 */
/**
 * Signs of sections a few metres apart would stand on top of each other. In rank order,
 * each sign that would cover one already placed moves further out along its lead until
 * both numbers read (at most a few steps).
 */
function fanOutSigns(container: HTMLElement) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const placed: DOMRect[] = []
  const signs = [...container.querySelectorAll<HTMLElement>('.map-section')].toSorted(
    (a, b) => Number(a.dataset.rank) - Number(b.dataset.rank),
  )
  for (const sign of signs) {
    const badge = sign.querySelector<HTMLElement>('.map-section__badge')
    if (badge === null) continue
    let step = 0
    sign.style.setProperty('--lead-extra', '0rem')
    let box = badge.getBoundingClientRect()
    while (step < FAN_STEPS && placed.some((other) => overlaps(box, other))) {
      step += 1
      sign.style.setProperty('--lead-extra', `${step * FAN_STEP_REM}rem`)
      box = badge.getBoundingClientRect()
    }
    // A little room around each badge, so the rings do not touch either.
    const pad = rem / 4
    placed.push(new DOMRect(box.left - pad, box.top - pad, box.width + 2 * pad, box.height + 2 * pad))
  }
}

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
  // help mode: a help place that may give way comes after those that may not.
  if (place.dataset.story === 'true') return place.dataset.yields === 'true' ? 1 : 0
  if (layerOn && place.dataset.access === 'none') return 1
  if (layerOn && place.dataset.access === 'longer') return 2
  return 3
}

// Where a place's name may stand, best first: right of its dot (the rule), else left of it,
// under it or above it. Only the places the story or the damage is about move; the rest keep
// their names on the right or show their dot alone.
type LabelSide = 'right' | 'left' | 'below' | 'above'
const LABEL_SIDES: LabelSide[] = ['right', 'left', 'below', 'above']

type LabelSpot = { mode: string; side: LabelSide; hard: number; soft: number }

/**
 * Place names give way to each other on a crowded map. In priority order, each place shows
 * its name and line of detail if they fit, else its name alone, else its dot alone: a label
 * fits when it stays on the free part of the map and touches no dot, sign, label or the
 * callout already placed.
 *
 * A story place, a place cut off and a place with a longer drive try every side of their
 * dot, and may cover the muted dot of a place the map is not about (their name is drawn over
 * it) rather than give up their line of detail. They never lose their name: if nothing is
 * clear, the label stands where it covers least.
 */
function declutterPlaces(
  container: HTMLElement,
  reservedTop: number,
  reservedLeft: number,
  layerOn: boolean,
) {
  const frame = container.getBoundingClientRect()
  const top = frame.top + reservedTop
  const left = frame.left + reservedLeft
  const free = new DOMRect(left, top, frame.right - left, frame.bottom - top)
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
  const muted = (mark: Element) => {
    const owner = mark.matches('.map-place__dot') ? mark.closest<HTMLElement>('.map-place') : null
    return owner !== null && placePriority(owner, layerOn) === 3
  }
  const taken = [...fixed].map((mark) => ({
    mark,
    box: mark.getBoundingClientRect(),
    muted: muted(mark),
  }))
  const places = [...container.querySelectorAll<HTMLElement>('.map-place')].toSorted(
    (a, b) =>
      placePriority(a, layerOn) - placePriority(b, layerOn) ||
      Number(b.dataset.residents) - Number(a.dataset.residents),
  )
  for (const place of places) {
    const text = place.querySelector<HTMLElement>('.map-place__text')
    if (text === null) continue
    const dot = place.querySelector('.map-place__dot')
    const named = placePriority(place, layerOn) < 3
    // help mode: a help place that gives way tries every side, but keeps its dot alone
    // rather than cover another label.
    const yields = place.dataset.yields === 'true'
    const modes = place.querySelector('.map-place__detail') === null ? ['name'] : ['full', 'name']
    const sides = named ? LABEL_SIDES : LABEL_SIDES.slice(0, 1)
    // Each spot, in order of preference, with what it covers: off the free part of the map
    // (counted twice) and other marks (`hard`), muted dots (`soft`). Its own dot is no cost.
    const spots: LabelSpot[] = modes.flatMap((mode) =>
      sides.map((side) => {
        place.dataset.label = mode
        place.dataset.side = side
        const box = text.getBoundingClientRect()
        let hard = 2 * (box.width * box.height - overlapArea(box, free))
        let soft = 0
        for (const other of taken) {
          if (other.mark === dot) continue
          if (other.muted) soft += overlapArea(box, other.box)
          else hard += overlapArea(box, other.box)
        }
        return { mode, side, hard, soft }
      }),
    )
    const clear = spots.find((spot) => spot.hard === 0 && spot.soft === 0)
    // Over muted dots only: the fullest label, then the one that covers least of them.
    const overDots = modes
      .map((mode) =>
        spots
          .filter((spot) => spot.mode === mode && spot.hard === 0)
          .toSorted((a, b) => a.soft - b.soft)[0],
      )
      .find((spot) => spot !== undefined)
    const least = spots.toSorted((a, b) => a.hard + a.soft - (b.hard + b.soft))[0]
    const chosen = clear ?? (named ? (overDots ?? (yields ? undefined : least)) : undefined)
    place.dataset.label = chosen?.mode ?? 'dot'
    place.dataset.side = chosen?.side ?? 'right'
    if (chosen !== undefined) {
      taken.push({ mark: text, box: text.getBoundingClientRect(), muted: false })
    }
  }
}

/** How far down the map is covered by elements marked `data-map-cover="top"`, or 0. */
function coveredTop(element: HTMLElement): number {
  // The cover lies next to the map, beside its root (each map view sits inside the root).
  const mapElement = element.closest<HTMLElement>('.valley-map') ?? element
  const covers = mapElement.parentElement?.querySelectorAll('[data-map-cover="top"]') ?? []
  const top = mapElement.getBoundingClientRect().top
  return Math.max(0, ...[...covers].map((cover) => cover.getBoundingClientRect().bottom - top))
}

/**
 * How far up the map is covered by elements marked `data-map-cover="bottom"` (the Present
 * caption band, fixed over the bottom of the screen, outside the map's own box), or 0.
 */
function coveredBelow(element: HTMLElement): number {
  const mapElement = element.closest<HTMLElement>('.valley-map') ?? element
  const covers = [...document.querySelectorAll<HTMLElement>('[data-map-cover="bottom"]')]
  return coveredBottom(
    mapElement.getBoundingClientRect(),
    covers.map((cover) => cover.getBoundingClientRect()),
  )
}

/** What a fit of the view depends on: the covered top and bottom and the size of the map. */
function fitKey(element: HTMLElement): string {
  const root = element.closest<HTMLElement>('.valley-map') ?? element
  return `${Math.round(coveredTop(element))} ${Math.round(coveredBelow(element))} ${root.clientWidth} ${root.clientHeight}`
}

/** The camera padding, pushed below whatever covers the top of the map. */
function paddingFor(padding: Margins, scale: number, mapElement: HTMLElement | null): Margins {
  const room = scaled(padding, scale)
  const covered = mapElement === null ? 0 : coveredTop(mapElement)
  const below = mapElement === null ? 0 : coveredBelow(mapElement)
  return {
    ...room,
    top: covered > 0 ? Math.max(room.top, covered + COVER_GAP * scale) : room.top,
    // The bottom room is for the names under the dots: over a bottom cover it comes on top.
    bottom: room.bottom + below,
  }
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

/**
 * What the map tells: the sections a repair would rebuild (one picked section or a repair
 * plan), the places behind them, and what the rebuild gives (the callout's numbers).
 */
export type MapStory = { sectionIds: string[]; placeIds: string[]; effect: IfRebuilt }

export type ValleyMapProps = {
  data: DemoData
  /** In `rank` order. */
  sections: SectionView[]
  layerOn: boolean
  /** The one section picked from the list: its sign wears the picked ring. */
  pickedSectionId: string | null
  /**
   * The story on the map, or null for none. Left out, it is the picked section, so a screen
   * that passes only `pickedSectionId` keeps working.
   */
  story?: MapStory | null
  /** Help mode: the places of the help tab and what each needs; null or left out, off. */
  help?: HelpMapLayer | null
  /** True while the story is shown rebuilt (simulated), false for after the flood. */
  restored: boolean
  /**
   * Before and after side by side: after the flood left of a divider, the story rebuilt
   * (simulated) right of it. Only with a story; while on, `restored` is ignored.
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
  layerOn: boolean
  /** Behind a story section: always named, with its line of detail. */
  story: boolean
  /** help mode: in a large scope, a help place whose name may give way to others. */
  yields: boolean
  /** Behind the story while it is picked (focused): stays in front, the rest steps back. */
  behindPicked: boolean
  /** While the story is shown rebuilt and this place lies behind it, what its line says. */
  rebuiltBehind: RebuiltNote | null
  /** Shown reached again by the simulated rebuild; `order` staggers the rings. */
  rebuilt: boolean
  order: number
  /** help mode: the place's name and line of detail on the help tab, else null. */
  help: HelpLabel | null
}

function PlaceLabel({
  place,
  layerOn,
  story,
  behindPicked,
  rebuiltBehind,
  rebuilt,
  order,
  help,
  yields,
}: PlaceLabelProps) {
  const detail = help?.detail ?? (layerOn ? placeDetail(place, rebuiltBehind) : null)
  return (
    <div
      className="map-place"
      data-access={place.access}
      data-story={story}
      data-yields={yields}
      data-residents={place.residents}
      data-behind-picked={behindPicked}
      data-rebuilt={rebuilt}
      data-road-back={roadBack(place, rebuiltBehind)}
      style={{ '--order': order } as CSSProperties}
    >
      <span className="map-place__dot" />
      <span className="map-place__text">
        <span className="map-place__name">{help?.name ?? place.name}</span>
        {detail !== null && <span className="map-place__detail">{detail}</span>}
      </span>
    </div>
  )
}

type CalloutProps = { effect: IfRebuilt }

// What the rebuild gives, large enough for the back of the room, beside the story on a
// lead. Road access back first when it brings any, then the shorter drive. Every number is
// a field of the file (if_rebuilt, or the repair plan's effect); the word SIMULATED says
// what it is.
function Callout({ effect }: CalloutProps) {
  const access = effect.residents_access_restored > 0
  const shorter = effect.residents_shorter_drive > 0
  return (
    <div className="map-callout">
      <span className="map-callout__lead" />
      <div className="map-callout__plate">
        <span className="map-callout__tag">Simulated</span>
        {access && (
          <>
            <span className="map-callout__figure">+{whole(effect.residents_access_restored)}</span>
            <span className="map-callout__caption">estimated residents regain a modelled road</span>
          </>
        )}
        {access && shorter && (
          <span className="map-callout__more">
            <span className="map-callout__figure map-callout__figure--second">
              −{whole(effect.minutes_saved_mean)} min
            </span>
            <span className="map-callout__caption">
              for {whole(effect.residents_shorter_drive)} more estimated residents
            </span>
          </span>
        )}
        {!access && shorter && (
          <>
            <span className="map-callout__figure">{whole(effect.residents_shorter_drive)}</span>
            <span className="map-callout__caption">estimated residents: modelled drive shorter</span>
            <span className="map-callout__figure map-callout__figure--second">
              −{whole(effect.minutes_saved_mean)} min
            </span>
          </>
        )}
      </div>
    </div>
  )
}

/** The story of the picked section alone, for a screen that passes no story of its own. */
function pickedStory(view: SectionView | undefined): MapStory | null {
  if (view === undefined) return null
  return {
    sectionIds: [view.section.id],
    placeIds: view.places.map((place) => place.id),
    effect: view.section.if_rebuilt,
  }
}

/** The sections of a story, in the order it names them, that the file has. */
function storySections(sections: SectionView[], story: MapStory | null): Section[] {
  if (story === null) return []
  return story.sectionIds.flatMap((id) => {
    const view = sections.find((one) => one.section.id === id)
    return view === undefined ? [] : [view.section]
  })
}

type MapViewProps = {
  data: DemoData
  sections: SectionView[]
  layerOn: boolean
  pickedSectionId: string | null
  story: MapStory | null
  /** help mode: the places of the help tab; while set, the story is not shown. */
  help?: HelpMapLayer | null
  restored: boolean
  /**
   * The base map this one lies over and follows, or null for the base map itself. A map
   * that follows is still: no camera of its own, no pointer, no animation, end states only.
   */
  follow: MapLibreMap | null
  /** How much of the map, from the left, is hidden (the compare divider), in per cent. */
  clipLeft?: number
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
  story,
  help = null,
  restored,
  follow,
  clipLeft = 0,
  onMap,
  onSettled,
  onFailed,
}: MapViewProps) {
  const still = follow !== null
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const cameraOnStory = useRef<string | null>(null)
  // The cover height and map size the view was last fitted to.
  const fittedTo = useRef('')
  const storyAt = useRef(0)
  const storySeen = useRef<string | null>(null)
  // The map the effects may still draw on: cleared the moment it is removed, before React
  // has rendered without it, so a pending animation frame never touches a removed map.
  const liveMap = useRef<MapLibreMap | null>(null)
  const scale = useRef(1)
  const settled = useEffectEvent(() => onSettled?.())
  const reportMap = useEffectEvent((created: MapLibreMap | null) => onMap?.(created))
  const failed = useEffectEvent(() => onFailed?.())
  // The base map this one starts from, read once when it is made.
  const startFrom = useRef(follow)

  // help mode: the places of the help tab take the part of the story. They are named with
  // their estimated residents and water per day (helpLabel), ringed, and placed first by the
  // label pass; every other place is muted and keeps its name alone. No closure carries the
  // screen (the closures stay drawn, their signs without a rank) and the camera holds the
  // help places under the band. The story and the picked section are ignored meanwhile.
  const helpOn = help !== null
  const helpLabels = new Map((help?.places ?? []).map((need) => [need.placeId, helpLabel(need)]))
  // What the camera follows (the places in scope) and what the labels say.
  const helpScope = help === null ? null : `help ${[...helpLabels.keys()].join(' ')}`
  const helpText = help === null ? null : [...helpLabels.values()].map((one) => one.detail).join('|')

  const shownStory = layerOn && !helpOn ? story : null
  const storyKey = shownStory === null ? null : shownStory.sectionIds.join(' ')
  const storyList = storySections(sections, shownStory)
  // One closure carries the screen: the story's sections, else the top of the ranking; none
  // in help mode.
  const storyIds = helpOn
    ? []
    : (shownStory?.sectionIds ??
      (layerOn && sections[0] !== undefined ? [sections[0].section.id] : []))
  // The story being shown rebuilt, and the one whose rebuild has finished drawing. A new
  // story, or a step back to "after the flood", starts the drawing over.
  const rebuilding = shownStory !== null && restored ? storyKey : null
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
        fitBoundsOptions: {
          padding: paddingFor(OVERVIEW_PADDING, size, container.parentElement),
        },
        maxBounds: roamingBounds(overview),
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        locale: { 'Map.Title': 'Map of the valley roads' },
      })
      created.touchZoomRotate.disableRotation()
      fittedTo.current = fitKey(container)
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
    cameraOnStory.current = null

    created.once('load', () => {
      const damage = damageCollections(data.scenario)
      created.addSource(SOURCE.basemap, { type: 'geojson', data: data.basemap })
      created.addSource(SOURCE.unobserved, { type: 'geojson', data: damage.unobserved })
      created.addSource(SOURCE.warnings, { type: 'geojson', data: damage.warnings })
      created.addSource(SOURCE.warningPoints, { type: 'geojson', data: damage.warningPoints })
      created.addSource(SOURCE.sections, { type: 'geojson', data: damage.sections })
      created.addSource(SOURCE.picked, { type: 'geojson', data: sectionCollection([]) })
      created.addSource(SOURCE.rebuilt, { type: 'geojson', data: sectionCollection([]) })
      created.addSource(SOURCE.drawing, {
        type: 'geojson',
        data: sectionCollection([]),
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

  // While a story is shown the rest steps back: the roads, the other damage, and (in
  // valleyMap.css) the markers of everything that is not the story.
  const focused = shownStory !== null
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

  // Only the story sections are drawn as wide red closures; the others are red strokes.
  const storyIdsKey = storyIds.join(' ')
  useEffect(() => {
    if (map === null) return
    const ids = storyIdsKey === '' ? [] : storyIdsKey.split(' ')
    for (const [layer, paint] of Object.entries(storyStyle(ids, scale.current))) {
      map.setPaintProperty(layer, 'line-width', paint['line-width'])
      if (paint['line-color'] !== undefined) {
        map.setPaintProperty(layer, 'line-color', paint['line-color'])
      }
    }
  }, [map, storyIdsKey])

  // The sections of the story, read by the effects below; the story itself is a new object
  // on every render, so the effects follow storyKey, which names the same sections.
  const currentList = useEffectEvent((): Section[] => storyList)

  // The story sections drawn again at full strength, and the yellow rim around them.
  useEffect(() => {
    if (map === null) return
    const shown = currentList()
    map.getSource<GeoJSONSource>(SOURCE.picked)?.setData(sectionCollection(shown))
    map.setFilter(PICKED_LAYER, storyFilter(shown.map((section) => section.id)))
  }, [map, sections, storyKey])

  // When the story last changed: the rebuild waits for the camera after a new story, not
  // after a toggle back to "rebuilt". Declared before the rebuild, so it runs first.
  useEffect(() => {
    if (storySeen.current !== storyKey) {
      storySeen.current = storyKey
      storyAt.current = clock()
    }
  }, [storyKey])

  // The provisional roads are drawn along the story sections, one after the other, start
  // to end, over the red closures: each road's yellow edges and dark body share one front,
  // and once drawn it moves to the drawn roads and gets its centre dash. With reduced motion
  // (or on the still map) they are all there at once.
  useEffect(() => {
    if (map === null) return
    const drawing = map.getSource<GeoJSONSource>(SOURCE.drawing)
    const done = map.getSource<GeoJSONSource>(SOURCE.rebuilt)
    const setProgress = (progress: number) => {
      if (liveMap.current !== map) return
      for (const [layer, gradient] of Object.entries(rebuiltGradients(progress))) {
        map.setPaintProperty(layer, 'line-gradient', gradient)
      }
    }
    const fade = (duration: number, delay = 0) => ({ duration, delay })
    const layersShown = [...REBUILT_LAYERS, ...DONE_LAYERS, REBUILT_DASH_LAYER]
    if (rebuilding === null) {
      for (const layer of [...layersShown, PICKED_LAYER]) {
        map.setPaintProperty(layer, 'line-opacity-transition', fade(instant ? 0 : UNDO_MS))
      }
      for (const layer of layersShown) map.setPaintProperty(layer, 'line-opacity', 0)
      map.setPaintProperty(PICKED_LAYER, 'line-opacity', PICKED_RIM_OPACITY)
      return
    }

    const list = currentList()
    for (const layer of layersShown) {
      map.setPaintProperty(layer, 'line-opacity-transition', fade(0))
      map.setPaintProperty(layer, 'line-opacity', 1)
    }
    if (instant) {
      drawing?.setData(sectionCollection([]))
      done?.setData(sectionCollection(list))
      map.setPaintProperty(PICKED_LAYER, 'line-opacity-transition', fade(0))
      map.setPaintProperty(PICKED_LAYER, 'line-opacity', 0)
      return
    }

    // Right after a new story the camera is still moving; a toggle on a settled view starts
    // soon. Each section gets an equal share of the time, a little under a second at most.
    const sinceStory = clock() - storyAt.current
    const delay = Math.max(DRAW_DELAY_MS - sinceStory, 60)
    const each = Math.max(Math.min(DRAW_MS, DRAW_ALL_MS / Math.max(list.length, 1)), DRAW_MIN_MS)
    done?.setData(sectionCollection([]))
    drawing?.setData(sectionCollection(list.slice(0, 1)))
    setProgress(0)
    map.setPaintProperty(PICKED_LAYER, 'line-opacity-transition', fade(each * list.length, delay))
    map.setPaintProperty(PICKED_LAYER, 'line-opacity', 0)

    let frame = 0
    let index = 0
    let start = clock() + delay
    const tick = (now: number) => {
      if (liveMap.current !== map) return
      const progress = drawProgress(now - start, each)
      setProgress(progress)
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
        return
      }
      index += 1
      done?.setData(sectionCollection(list.slice(0, index)))
      if (index >= list.length) {
        drawing?.setData(sectionCollection([]))
        setDrawnFor(rebuilding)
        return
      }
      drawing?.setData(sectionCollection(list.slice(index, index + 1)))
      setProgress(0)
      start = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [map, rebuilding, instant])

  // The camera holds the story: its sections, its places and the hospital; without one, the
  // overview. It moves only when the story changes, never on the first frame (the view the
  // map opened with is already the overview), and never on a map that follows.
  const fitStory = useEffectEvent((target: MapLibreMap, duration: number = CAMERA_MS) => {
    const mapElement = containerRef.current?.parentElement ?? null
    fittedTo.current = mapElement === null ? '' : fitKey(mapElement)
    // help mode: the help places and the hospital, with the padding of a story; an empty
    // scope, the overview.
    const helpAt =
      help === null ? [] : helpPoints(help, [data.scenario.target.lon, data.scenario.target.lat])
    if (helpAt.length > 0) {
      target.fitBounds(boundsOf(helpAt), {
        padding: paddingFor(FOCUS_PADDING, scale.current, mapElement),
        maxZoom: FOCUS_MAX_ZOOM,
        duration,
      })
      return
    }
    if (shownStory === null) {
      target.fitBounds(boundsOf(overviewPoints(data)), {
        padding: paddingFor(OVERVIEW_PADDING, scale.current, mapElement),
        duration,
      })
      return
    }
    const hospital: LonLat = [data.scenario.target.lon, data.scenario.target.lat]
    const places = data.scenario.places.filter((place) => shownStory.placeIds.includes(place.id))
    const geometries = currentList().map((section) => section.geometry)
    target.fitBounds(boundsOf(storyPoints(geometries, places, hospital)), {
      padding: paddingFor(FOCUS_PADDING, scale.current, mapElement),
      maxZoom: FOCUS_MAX_ZOOM,
      duration,
    })
  })
  // In help mode the camera follows the places in scope instead of the story.
  const cameraKey = helpScope ?? storyKey
  useEffect(() => {
    if (map === null || still) return
    if (cameraOnStory.current === cameraKey) return
    cameraOnStory.current = cameraKey
    fitStory(map)
  }, [map, cameraKey, still])

  // What covers the top of the map (the answer band) changes height with its text, the
  // Present caption comes and goes over its bottom and changes height with each step, and
  // the map itself changes size with the window and the screen around it. When any of these
  // changes, the view is fitted again, briefly, so the hospital and the story stay in the
  // free part of the map.
  useEffect(() => {
    const element = containerRef.current?.parentElement
    if (map === null || still || !(element instanceof HTMLElement)) return
    const root = element.closest<HTMLElement>('.valley-map') ?? element
    let frame = 0
    const check = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (fitKey(element) !== fittedTo.current) fitStory(map, REFIT_MS)
      })
    }
    const observer = new ResizeObserver(check)
    observer.observe(root)
    for (const cover of root.parentElement?.querySelectorAll('[data-map-cover="top"]') ?? []) {
      observer.observe(cover)
    }
    // The bottom cover lives outside the map's box and mounts later: watch for it.
    const watched = new Set<Element>()
    const watchBottom = () => {
      for (const cover of document.querySelectorAll('[data-map-cover="bottom"]')) {
        if (watched.has(cover)) continue
        watched.add(cover)
        observer.observe(cover)
      }
      check()
    }
    const mounts = new MutationObserver(watchBottom)
    mounts.observe(document.body, { childList: true, subtree: true })
    watchBottom()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      mounts.disconnect()
    }
  }, [map, still, layerOn])

  // The callout and then the place names are placed once the markers have their size, a
  // moment after every camera move and whenever the marks on the map change.
  const place = useEffectEvent(() => {
    const container = containerRef.current?.parentElement
    if (!(container instanceof HTMLElement)) return
    const reservedTop = Math.max(
      coveredTop(container),
      scaled(FOCUS_PADDING, scale.current).top - COVER_GAP * scale.current,
    )
    // The callout is placed around the story names where they stand by rule (right of their
    // dots); the names then move, if they must, around the callout.
    for (const one of container.querySelectorAll<HTMLElement>('.map-place[data-story="true"]')) {
      one.dataset.label = 'full'
      one.dataset.side = 'right'
    }
    // On the rebuilt side of the compare view, the callout and the names keep clear of the
    // divider and its handle too.
    const hiddenLeft =
      clipLeft > 0 ? (clipLeft / 100) * container.clientWidth + HANDLE_ROOM * scale.current : 0
    fanOutSigns(container)
    placeSectionTags(container)
    placeCallout(container, reservedTop, hiddenLeft, coveredBelow(container))
    // help mode: places outside the help scope are muted, whatever their access.
    declutterPlaces(container, coveredTop(container), hiddenLeft, layerOn && !helpOn)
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
  }, [map, layerOn, storyKey, pickedSectionId, restored, rebuilt, clipLeft, helpScope, helpText])

  const { scenario } = data
  const landing = signLanding(sections.length)
  const behind = shownStory?.placeIds ?? []
  const storyPlaceIds = helpOn
    ? [...helpLabels.keys()]
    : layerOn
      ? (shownStory?.placeIds ?? sections[0]?.places.map((one) => one.id) ?? [])
      : []
  const storyPlaces = scenario.places.filter((one) => behind.includes(one.id))
  // The story's signs carry no rank (sectionBadge), so the line names no section number.
  const note =
    rebuilt && shownStory !== null
      ? rebuiltNote(storyPlaces, shownStory.effect.residents_access_restored, 'the rebuilt road')
      : null
  // The callout says SIMULATED itself, so while it shows the signs carry no tag of their own.
  const callout = rebuilt && shownStory !== null && hasGain(shownStory.effect) ? shownStory.effect : null
  // The callout and the tag stand at the first story section.
  const anchor = storyList[0] ?? sections[0]?.section

  return (
    <div className="valley-map__view" data-still={still} data-ready={map !== null}>
      <div ref={containerRef} className="valley-map__canvas" />
      {map !== null && (
        <>
          {scenario.places.map((one) => (
            <MapMarker
              key={one.id}
              map={map}
              at={[one.lon, one.lat]}
              anchor="top-left"
              // A name that may stand over a muted dot (declutterPlaces) is drawn over it.
              level={
                // help mode: the help places over every other place.
                helpOn
                  ? helpLabels.has(one.id)
                    ? 4
                    : 1
                  : behind.includes(one.id)
                    ? 4
                    : storyPlaceIds.includes(one.id) || (layerOn && one.access !== 'unchanged')
                      ? 2
                      : 1
              }
            >
              <PlaceLabel
                place={one}
                layerOn={layerOn && !helpOn}
                help={helpLabels.get(one.id) ?? null}
                story={storyPlaceIds.includes(one.id)}
                yields={
                  // help mode: in a large scope only the places cut off never lose their name.
                  helpLabels.has(one.id) && helpLabels.size > HELP_NAMED_MAX && one.access !== 'none'
                }
                behindPicked={behind.includes(one.id)}
                rebuiltBehind={note !== null && behind.includes(one.id) ? note : null}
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
              // help mode: no section is picked.
              const isPicked = !helpOn && section.id === pickedSectionId
              const isStory = storyIds.includes(section.id)
              const isRebuilt = rebuilt && isStory
              const badge = sectionBadge(section, shownStory?.sectionIds ?? [])
              // A section that gives nothing when rebuilt alone is a red stroke on the road
              // only, until it is picked: dozens of numbered signs would bury the ones that
              // matter. A small story signs every section; a large one (every section
              // rebuilt) only its first and those that give something alone, while the
              // canvas still draws each of its closures and rebuilt roads.
              const signed =
                isPicked ||
                hasGain(section.if_rebuilt) ||
                (isStory && (storyIds.length <= SIGNED_STORY_MAX || section.id === anchor?.id))
              if (!signed) return null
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
                    data-rank={section.rank}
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
                      {badge !== null && <span className="map-section__rank">{badge}</span>}
                    </span>
                    <span className="map-section__lead" />
                    {section.id === anchor?.id && isStory && !isRebuilt && (
                      <span className="map-section__tag">{sectionTag(section.name)}</span>
                    )}
                    {section.id === anchor?.id && isRebuilt && callout === null && (
                      <span className="map-section__state">Simulated · rebuilt</span>
                    )}
                  </div>
                </MapMarker>
              )
            })}
          {anchor !== undefined && callout !== null && (
            <MapMarker map={map} at={midpoint(anchor.geometry)} anchor="center" level={6}>
              <Callout effect={callout} />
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

function clampSplit(value: number, low = 0, high = 100): number {
  return Math.min(Math.max(value, low), high)
}

type CompareProps = {
  base: MapLibreMap
  data: DemoData
  sections: SectionView[]
  layerOn: boolean
  pickedSectionId: string | null
  story: MapStory
}

// The story rebuilt (simulated) on a second map over the base map, cut at a divider the
// user drags: after the flood on the left, rebuilt on the right. On entering, once the
// camera has settled, the divider sweeps in from the right and comes to rest left of every
// story section and place, so the whole story shows rebuilt; if that would leave too little
// of the left side, through the middle of the story. It is measured once, not on every move.
function Compare({ base, story, ...view }: CompareProps) {
  const [split, setSplit] = useState(SPLIT_SWEEP_FROM)
  const [failed, setFailed] = useState(false)
  const frameRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const storyKey = story.sectionIds.join(' ')

  // Where the divider rests on the current camera: left of the story, or through its middle.
  const restingSplit = useEffectEvent((): number => {
    const width = base.getContainer().clientWidth
    const marks = storyPoints(
      storySections(view.sections, story).map((section) => section.geometry),
      view.data.scenario.places.filter((place) => story.placeIds.includes(place.id)),
      [view.data.scenario.target.lon, view.data.scenario.target.lat],
    ).slice(0, -1)
    const xs = marks.map((point) => base.project(point).x)
    if (width === 0 || xs.length === 0) return 50
    // The signs stand left of their sections, further when fanned out: as drawn, they count.
    const origin = base.getContainer().getBoundingClientRect().left
    const signs = [
      ...(base
        .getContainer()
        .closest('.valley-map')
        ?.querySelectorAll('.valley-map__view[data-still="false"] .map-section[data-story="true"]') ??
        []),
    ].map((sign) => sign.getBoundingClientRect().left - origin - SPLIT_SIGN_GAP * interfaceScale())
    const leftmost = Math.min(Math.min(...xs) - SPLIT_MARGIN * interfaceScale(), ...signs)
    const left = (leftmost / width) * 100
    const middle = (xs.reduce((sum, x) => sum + x, 0) / xs.length / width) * 100
    return clampSplit(left >= SPLIT_REST_MIN ? left : middle, SPLIT_REST_MIN, SPLIT_REST_MAX)
  })

  // The labels and the handle stand below whatever covers the top of the map; the labels
  // move further down when they would cover the hospital, and a section's tag that the
  // divider would cut in two is not shown.
  const arrange = useEffectEvent(() => {
    const frame = frameRef.current
    const root = frame?.closest<HTMLElement>('.valley-map')
    if (frame === null || root === null || root === undefined) return
    frame.style.setProperty('--cover-top', `${coveredTop(frame)}px`)
    frame.style.setProperty('--labels-drop', '0px')
    const labels = [...frame.querySelectorAll('.map-compare__label')]
      .map((label) => label.getBoundingClientRect())
      .filter((box) => box.width > 0)
    const hospital = [...root.querySelectorAll('.map-target')].map((mark) =>
      mark.getBoundingClientRect(),
    )
    const covered = hospital.filter((mark) => labels.some((label) => overlaps(label, mark)))
    if (covered.length > 0 && labels.length > 0) {
      const drop =
        Math.max(...covered.map((mark) => mark.bottom)) -
        Math.min(...labels.map((label) => label.top)) +
        8 * interfaceScale()
      frame.style.setProperty('--labels-drop', `${drop}px`)
    }
    const box = frame.getBoundingClientRect()
    const divider = box.left + (split / 100) * box.width
    for (const tag of root.querySelectorAll<HTMLElement>(
      '.valley-map__view[data-still="false"] .map-section__tag',
    )) {
      const rect = tag.getBoundingClientRect()
      tag.dataset.cut = String(rect.left < divider && rect.right > divider)
    }
  })
  useEffect(() => {
    const run = () => arrange()
    run()
    base.on('resize', run)
    base.on('moveend', run)
    return () => {
      base.off('resize', run)
      base.off('moveend', run)
      const root = base.getContainer().closest('.valley-map')
      for (const tag of root?.querySelectorAll<HTMLElement>('.map-section__tag') ?? []) {
        delete tag.dataset.cut
      }
    }
  }, [base])
  useEffect(() => {
    arrange()
  }, [split])

  useEffect(() => {
    let frame = 0
    let cancelled = false
    const sweep = () => {
      if (cancelled || dragging.current) return
      const rest = restingSplit()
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
  }, [base, storyKey])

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
        <MapView
          {...view}
          story={story}
          restored
          follow={base}
          clipLeft={split}
          onFailed={() => setFailed(true)}
        />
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
          aria-valuetext={`${Math.round(100 - split)} % of the map shows the rebuilt story`}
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
  story,
  help = null,
  restored,
  compare = false,
  onSettled,
}: ValleyMapProps) {
  const [base, setBase] = useState<MapLibreMap | null>(null)
  const picked = sections.find((view) => view.section.id === pickedSectionId)
  // help mode: no story, so no compare view either.
  const helpOn = help !== null
  const shownStory =
    layerOn && !helpOn ? (story === undefined ? pickedStory(picked) : story) : null
  const comparing = compare && shownStory !== null
  const view = { data, sections, layerOn, pickedSectionId }

  return (
    <div
      className="valley-map"
      data-layer={layerOn ? 'on' : 'off'}
      data-picked={shownStory !== null}
      data-restored={shownStory !== null && restored && !comparing}
      data-compare={comparing}
      data-help={helpOn ? 'on' : undefined}
      style={{ '--land-end': `${signLanding(sections.length).endMs}ms` } as CSSProperties}
    >
      <MapView
        {...view}
        story={shownStory}
        help={help}
        restored={restored && !comparing}
        follow={null}
        onMap={setBase}
        onSettled={onSettled}
      />
      {comparing && base !== null && (
        <Compare key={shownStory.sectionIds.join(' ')} base={base} story={shownStory} {...view} />
      )}
    </div>
  )
}
