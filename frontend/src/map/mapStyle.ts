import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl'

// The canvas cannot read CSS custom properties, so the map keeps its own copy of the palette.
// The same values are the `--map-*` tokens at the top of valleyMap.css; change both.
// The world is a temporary roadworks sign board: asphalt ground, pale grey roads, closure
// red, signal yellow for warnings and for the provisional (rebuilt) lane.
export const MAP_COLORS = {
  ground: '#2b2f36',
  /** Under every road: a darker asphalt edge that makes a road a road, not a stroke. */
  roadCasing: '#181a1f',
  roadMajor: '#dfe1e5',
  roadTertiary: '#c3c7cd',
  roadMid: '#a3a8b0',
  roadMinor: '#8b919a',
  black: '#111111',
  white: '#ffffff',
  signal: '#ffc800',
  destroyed: '#d52b1e',
  warning: '#ffc800',
  unobserved: '#a3a8b0',
  /** A destroyed section that is not the story: grey, so one closure carries the screen. */
  muted: '#8b919a',
  /** The simulated rebuild: temporary road markings are yellow. */
  rebuilt: '#ffc800',
  /** The body of the provisional road, a fresh dark asphalt between its yellow edges. */
  laneBody: '#1b1e23',
} as const

export const SOURCE = {
  basemap: 'basemap',
  sections: 'sections',
  warnings: 'warnings',
  warningPoints: 'warning-points',
  unobserved: 'unobserved',
  /** Only the picked section, with line metrics, so its rebuild can be drawn along it. */
  picked: 'picked',
} as const

/** The two warning signs, drawn by the map component and named here for the style. */
export const WARNING_IMAGE = {
  damaged: 'warning-damaged',
  possible: 'warning-possible',
} as const

type OpacityProperty = 'line-opacity' | 'icon-opacity'

/** The opacity properties that switch each damage layer on; every one starts at 0. */
export const DAMAGE_OPACITY: Record<string, OpacityProperty[]> = {
  'unobserved-gap': ['line-opacity'],
  'unobserved-line': ['line-opacity'],
  'warnings-casing': ['line-opacity'],
  'warnings-line': ['line-opacity'],
  'warnings-line-possible': ['line-opacity'],
  'warning-marks': ['icon-opacity'],
  'sections-casing': ['line-opacity'],
  'sections-edge': ['line-opacity'],
  'sections-line': ['line-opacity'],
}

const MAJOR_ROADS = [
  'motorway',
  'motorway_link',
  'trunk',
  'trunk_link',
  'primary',
  'primary_link',
  'secondary',
  'secondary_link',
]
const TERTIARY_ROADS = ['tertiary', 'tertiary_link']
const MINOR_ROADS = ['track', 'service', 'path', 'footway', 'cycleway', 'bridleway']
const POSSIBLY_DAMAGED = 'Possibly damaged'

// Widths of the fill of each kind of basemap road on the valley view, the mid view and close
// up; every road but a track also has a casing, CASING wider than its fill.
const MAJOR_WIDTH = [6.5, 9, 16] as const
const TERTIARY_WIDTH = [5, 7, 12] as const
const MID_WIDTH = [3.5, 5, 9] as const
const MINOR_WIDTH = [2, 2.5, 4] as const
const CASING = 3

type Widths = readonly [low: number, mid: number, high: number]

// Lines are drawn for a projector: nothing is thinner than two pixels on the valley view,
// and the road classes differ in width as well as in brightness. `scale` is the size of the
// interface text against its 16 px base, so lines grow with the screen as the words do.
function widthByZoom(scale: number, [low, mid, high]: Widths, extra = 0) {
  const at = (width: number) => (width + extra) * scale
  return { 'line-width': ['interpolate', ['linear'], ['zoom'], 9, at(low), 12, at(mid), 15, at(high)] }
}

const ROUND = { 'line-cap': 'round', 'line-join': 'round' }
const FLAT = { 'line-cap': 'butt', 'line-join': 'round' }

// A closed section is a barrier in the road: a red line with a white edge, set in a gap of
// asphalt so it never merges with the pale road it lies on. Wider than the widest road, so
// it covers the road it closes. The picked section and its rebuild use the same widths, so
// one covers the other exactly.
const CLOSURE_CASING = [13, 16, 24] as const
const CLOSURE_EDGE = [10, 12.5, 19] as const
const CLOSURE_LINE = [6.5, 8.5, 13] as const
// The yellow rim around the picked section, the canvas twin of the ring around its sign.
const PICKED_RIM = [18, 21, 30] as const
// The provisional road: a dark body between two yellow edge lines, a yellow dashed centre
// line, wider than the closure it replaces so it covers it and reads from the back of a
// room. Each yellow edge is (outer - body) / 2: 3 px on the focused view.
const LANE_OUTER = [17, 22, 30] as const
const LANE_BODY = [12, 16, 23] as const
// One width at every zoom: MapLibre cross-fades a dash pattern between whole zoom levels,
// and with a width that changes with zoom the two patterns differ and read as hatching.
const LANE_DASH = 2.5

/**
 * No `glyphs`, no `sprite`, no tile source: the style asks the network for nothing. No
 * background layer either: the canvas stays transparent and the asphalt is the plain colour
 * valleyMap.css paints under it. No glow, no gradient, no invented feature.
 */
export function valleyStyle(): StyleSpecification {
  return { version: 8, sources: {}, layers: [] }
}

type RoadKind = { id: string; classes: string[] | 'other'; color: string; widths: Widths }

// Local roads (everything that is not main, tertiary or a track), tertiary, main: drawn in
// that order, all casings first, so where two roads meet their fills join.
const ROAD_KINDS: RoadKind[] = [
  { id: 'roads-mid', classes: 'other', color: MAP_COLORS.roadMid, widths: MID_WIDTH },
  {
    id: 'roads-tertiary',
    classes: TERTIARY_ROADS,
    color: MAP_COLORS.roadTertiary,
    widths: TERTIARY_WIDTH,
  },
  { id: 'roads-major', classes: MAJOR_ROADS, color: MAP_COLORS.roadMajor, widths: MAJOR_WIDTH },
]

/**
 * The basemap roads drawn as roads: a pale fill on a dark asphalt casing, wider for the main
 * roads; tracks a thin dashed line without casing.
 */
export function roadLayers(scale: number): LayerSpecification[] {
  const roadClass = ['coalesce', ['get', 'road_class'], '']
  const named = [...MAJOR_ROADS, ...TERTIARY_ROADS, ...MINOR_ROADS]
  const filterOf = (classes: RoadKind['classes']) =>
    classes === 'other'
      ? ['!', ['in', roadClass, ['literal', named]]]
      : ['in', roadClass, ['literal', classes]]
  return [
    {
      id: 'roads-minor',
      type: 'line',
      source: SOURCE.basemap,
      filter: filterOf(MINOR_ROADS),
      layout: FLAT,
      paint: {
        'line-color': MAP_COLORS.roadMinor,
        'line-dasharray': [3, 2],
        ...widthByZoom(scale, MINOR_WIDTH),
      },
    },
    ...ROAD_KINDS.map(({ id, classes, widths }) => ({
      id: `${id}-casing`,
      type: 'line',
      source: SOURCE.basemap,
      filter: filterOf(classes),
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.roadCasing, ...widthByZoom(scale, widths, CASING) },
    })),
    ...ROAD_KINDS.map(({ id, classes, color, widths }) => ({
      id,
      type: 'line',
      source: SOURCE.basemap,
      filter: filterOf(classes),
      layout: ROUND,
      paint: { 'line-color': color, ...widthByZoom(scale, widths) },
    })),
  ] as LayerSpecification[]
}

/**
 * The damage layers, all invisible until the Copernicus layer is switched on. `revealMs` is
 * how long the whole landing of the lines takes: the unobserved road first, the warnings a
 * quarter later, the closed sections at half time, each fading in over half of it, so the
 * eye ends on what the ranking is about. The closure signs land after them (signLanding).
 */
export function damageLayers(revealMs: number, scale: number): LayerSpecification[] {
  const possiblyDamaged = ['==', ['get', 'grade'], POSSIBLY_DAMAGED]
  const step = revealMs / 4
  const fade = revealMs / 2
  const hiddenLine = (order: number) => ({
    'line-opacity': 0,
    'line-opacity-transition': { duration: fade, delay: order * step },
  })
  return [
    // The unobserved road is assumed open, so it must not look like the worst thing on the
    // map: the solid road turns into a thin, muted dashed one, "no observation". A dash drawn
    // straight on the solid basemap line would not read as a dash, so a gap in the asphalt
    // colour goes under it first.
    {
      id: 'unobserved-gap',
      type: 'line',
      source: SOURCE.unobserved,
      layout: ROUND,
      paint: {
        'line-color': MAP_COLORS.ground,
        ...hiddenLine(0),
        ...widthByZoom(scale, MAJOR_WIDTH, CASING + 1),
      },
    },
    {
      id: 'unobserved-line',
      type: 'line',
      source: SOURCE.unobserved,
      layout: FLAT,
      paint: {
        'line-color': MAP_COLORS.unobserved,
        'line-dasharray': [2, 1.6],
        ...hiddenLine(0),
        ...widthByZoom(scale, [2.5, 3, 5]),
      },
    },
    {
      id: 'warnings-casing',
      type: 'line',
      source: SOURCE.warnings,
      layout: ROUND,
      paint: {
        'line-color': MAP_COLORS.ground,
        ...hiddenLine(1),
        ...widthByZoom(scale, [11, 14, 21]),
      },
    },
    {
      id: 'warnings-line',
      type: 'line',
      source: SOURCE.warnings,
      filter: ['!', possiblyDamaged],
      layout: ROUND,
      paint: {
        'line-color': MAP_COLORS.warning,
        ...hiddenLine(1),
        ...widthByZoom(scale, [6, 8, 13]),
      },
    },
    {
      id: 'warnings-line-possible',
      type: 'line',
      source: SOURCE.warnings,
      filter: possiblyDamaged,
      layout: FLAT,
      paint: {
        'line-color': MAP_COLORS.warning,
        'line-dasharray': [1, 0.8],
        ...hiddenLine(1),
        ...widthByZoom(scale, [6, 8, 13]),
      },
    },
    // A damaged stretch is too short to see on the valley view, so each one carries a small
    // warning sign: a triangle with a red rim, yellow for Damaged, white for Possibly
    // damaged. A triangle and not a dot, because dots on this map are places. Warnings are
    // context, not the story: small and muted (WARNING_OPACITY).
    {
      id: 'warning-marks',
      type: 'symbol',
      source: SOURCE.warningPoints,
      layout: {
        'icon-image': ['case', possiblyDamaged, WARNING_IMAGE.possible, WARNING_IMAGE.damaged],
        'icon-size': 0.75 * scale,
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
      paint: {
        'icon-opacity': 0,
        'icon-opacity-transition': { duration: fade, delay: step },
      },
    },
    {
      id: 'sections-casing',
      type: 'line',
      source: SOURCE.sections,
      layout: ROUND,
      paint: {
        'line-color': MAP_COLORS.ground,
        ...hiddenLine(2),
        ...widthByZoom(scale, CLOSURE_CASING),
      },
    },
    {
      id: 'sections-edge',
      type: 'line',
      source: SOURCE.sections,
      layout: ROUND,
      paint: {
        'line-color': storyPaint(null)['sections-edge'],
        ...hiddenLine(2),
        ...widthByZoom(scale, CLOSURE_EDGE),
      },
    },
    {
      id: 'sections-line',
      type: 'line',
      source: SOURCE.sections,
      layout: ROUND,
      paint: {
        'line-color': storyPaint(null)['sections-line'],
        ...hiddenLine(2),
        ...widthByZoom(scale, CLOSURE_LINE),
      },
    },
  ] as LayerSpecification[]
}

/**
 * The colours of the destroyed sections: the story section (the picked one, else rank 1) is
 * a red closure with a white edge; every other one a grey line in its asphalt gap.
 */
export function storyPaint(
  storyId: string | null,
): Record<'sections-edge' | 'sections-line', ExpressionSpecification> {
  const isStory: ExpressionSpecification = ['==', ['get', 'id'], storyId ?? '']
  return {
    'sections-edge': ['case', isStory, MAP_COLORS.white, MAP_COLORS.ground],
    'sections-line': ['case', isStory, MAP_COLORS.destroyed, MAP_COLORS.muted],
  }
}

export const PICKED_LAYER = 'section-picked'

/** Matches the one section with this id; an empty id matches none. */
export function pickedFilter(sectionId: string | null): FilterSpecification {
  return ['==', ['get', 'id'], sectionId ?? '']
}

/** How strong the yellow rim of the picked section is, after the flood. */
export const PICKED_RIM_OPACITY = 1

/**
 * A yellow rim around the picked section, outside its asphalt gap: the same mark as the ring
 * around its sign. Crisp, no blur. It fades out while the rebuild is drawn, when the section
 * itself turns yellow.
 */
export function pickedLayer(scale: number): LayerSpecification {
  return {
    id: PICKED_LAYER,
    type: 'line',
    source: SOURCE.sections,
    filter: pickedFilter(null),
    layout: ROUND,
    paint: {
      'line-color': MAP_COLORS.signal,
      'line-opacity': PICKED_RIM_OPACITY,
      ...widthByZoom(scale, PICKED_RIM),
    },
  } as LayerSpecification
}

/** The two layers that draw the simulated rebuild along the picked section. */
export const REBUILT_LAYERS = ['picked-rebuilt-casing', 'picked-rebuilt'] as const

/** The yellow dashed centre line of the provisional road, painted once it is drawn. */
export const REBUILT_DASH_LAYER = 'picked-rebuilt-dash'

type RebuiltLayer = (typeof REBUILT_LAYERS)[number]

const REBUILT_COLOR: Record<RebuiltLayer, string> = {
  'picked-rebuilt-casing': MAP_COLORS.rebuilt,
  'picked-rebuilt': MAP_COLORS.laneBody,
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * The colour along the picked section when `progress` (0 to 1) of it has been rebuilt:
 * `color` up to that point, nothing after it, so the red closure under it shows through. At
 * 1 the whole line, both round ends included, is in that colour.
 */
export function rebuiltGradient(
  progress: number,
  color: string = MAP_COLORS.rebuilt,
): ExpressionSpecification {
  const done = withAlpha(color, 1)
  if (progress >= 1) return ['interpolate', ['linear'], ['line-progress'], 0, done, 1, done]
  const todo = withAlpha(color, 0)
  return ['step', ['line-progress'], done, Math.max(progress, 0), todo]
}

/** `line-gradient` of each rebuild layer at this progress. */
export function rebuiltGradients(progress: number): Record<RebuiltLayer, ExpressionSpecification> {
  return {
    'picked-rebuilt-casing': rebuiltGradient(progress, REBUILT_COLOR['picked-rebuilt-casing']),
    'picked-rebuilt': rebuiltGradient(progress, REBUILT_COLOR['picked-rebuilt']),
  }
}

/** How far the rebuild has been drawn `elapsedMs` into a draw of `durationMs`, eased out. */
export function drawProgress(elapsedMs: number, durationMs: number): number {
  if (durationMs <= 0) return 1
  const t = Math.min(Math.max(elapsedMs / durationMs, 0), 1)
  return 1 - (1 - t) ** 3
}

/**
 * The picked section drawn again over everything else of the damage layer, at full strength
 * while the rest is dimmed, plus the provisional road that is drawn along it (empty until
 * then).
 */
export function pickedLayers(scale: number): LayerSpecification[] {
  return [
    {
      id: 'picked-casing',
      type: 'line',
      source: SOURCE.picked,
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.ground, ...widthByZoom(scale, CLOSURE_CASING) },
    },
    {
      id: 'picked-edge',
      type: 'line',
      source: SOURCE.picked,
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.white, ...widthByZoom(scale, CLOSURE_EDGE) },
    },
    {
      id: 'picked-line',
      type: 'line',
      source: SOURCE.picked,
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.destroyed, ...widthByZoom(scale, CLOSURE_LINE) },
    },
    {
      id: 'picked-rebuilt-casing',
      type: 'line',
      source: SOURCE.picked,
      layout: ROUND,
      paint: {
        'line-gradient': rebuiltGradient(0, REBUILT_COLOR['picked-rebuilt-casing']),
        ...widthByZoom(scale, LANE_OUTER),
      },
    },
    {
      id: 'picked-rebuilt',
      type: 'line',
      source: SOURCE.picked,
      layout: ROUND,
      paint: {
        'line-gradient': rebuiltGradient(0, REBUILT_COLOR['picked-rebuilt']),
        ...widthByZoom(scale, LANE_BODY),
      },
    },
  ] as LayerSpecification[]
}

/**
 * The yellow dashed centre line of the provisional road, painted once the road is drawn.
 * From the sections source with a filter, not from the picked source: MapLibre draws a dash
 * pattern on a source with line metrics as fine hatching.
 */
export function rebuiltDashLayer(scale: number): LayerSpecification {
  return {
    id: REBUILT_DASH_LAYER,
    type: 'line',
    source: SOURCE.sections,
    filter: pickedFilter(null),
    layout: FLAT,
    paint: {
      'line-color': MAP_COLORS.rebuilt,
      'line-dasharray': [2.5, 2],
      'line-opacity': 0,
      'line-width': LANE_DASH * scale,
    },
  } as LayerSpecification
}

/** How far the context steps back while a section is picked. */
export const FOCUS_DIM = { roads: 0.75, damage: 0.45 } as const

/** Warnings are context: muted even with nothing picked. */
export const WARNING_OPACITY = 0.6
const WARNING_LAYERS = new Set(['warnings-line', 'warnings-line-possible', 'warning-marks'])

// Layers in the asphalt colour only cut a gap in the road under them (a dash, a casing).
// Dimmed they would let that road show through, so they keep their strength.
const CUT_LAYERS = new Set(['unobserved-gap', 'warnings-casing', 'sections-casing'])

/**
 * The opacity of every damage layer: hidden with the layer off, full with it on, and dimmed
 * while a section is picked (the picked one is drawn again at full strength on top).
 */
export function damageOpacity(layerOn: boolean, focused: boolean): Record<string, number> {
  return Object.fromEntries(
    Object.keys(DAMAGE_OPACITY).map((layer) => {
      if (!layerOn) return [layer, 0]
      if (focused && !CUT_LAYERS.has(layer)) return [layer, FOCUS_DIM.damage]
      return [layer, WARNING_LAYERS.has(layer) ? WARNING_OPACITY : 1]
    }),
  )
}

/** The opacity of the basemap roads, dimmed while a section is picked. */
export function roadOpacity(focused: boolean): Record<string, number> {
  const roads = focused ? FOCUS_DIM.roads : 1
  return Object.fromEntries(roadLayers(1).map((layer) => [layer.id, roads]))
}

/** How the damage lands when the layer is switched on, in milliseconds after the switch. */
export const LANDING = {
  /** The lines: unobserved road, warnings, closed sections (see damageLayers). */
  linesMs: 800,
  /** The first closure sign lands as the closed sections are half faded in. */
  firstSignMs: 450,
  /** One sign after the other, at most this far apart... */
  signGapMs: 180,
  /** ...and all of them within this, however many sections the file has. */
  signsWithinMs: 720,
  /** How long one sign takes to land. */
  stampMs: 220,
} as const

/**
 * When each closure sign lands, by its position in rank order (0 is rank 1), and when the
 * last one has landed. The signs land in reverse rank order, so the top one comes last and
 * the eye stays on it.
 */
export function signLanding(count: number): { delays: number[]; endMs: number } {
  const gap = count > 1 ? Math.min(LANDING.signGapMs, LANDING.signsWithinMs / (count - 1)) : 0
  const delays = Array.from(
    { length: count },
    (_, position) => LANDING.firstSignMs + (count - 1 - position) * gap,
  )
  const endMs = LANDING.firstSignMs + Math.max(count - 1, 0) * gap + LANDING.stampMs
  return { delays, endMs }
}
