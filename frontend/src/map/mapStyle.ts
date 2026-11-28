import type { FilterSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl'

// The canvas cannot read CSS custom properties, so the map keeps its own copy of the palette.
// The same values are the `--color-map-*` and damage tokens in index.css; change both.
export const MAP_COLORS = {
  ground: '#0a111c',
  roadMajor: '#c3cfde',
  roadMid: '#8796ab',
  roadMinor: '#7384a0',
  destroyed: '#ff5d55',
  warning: '#ffb224',
  unobserved: '#a5a9f2',
  picked: '#2ee6c5',
} as const

export const SOURCE = {
  basemap: 'basemap',
  sections: 'sections',
  warnings: 'warnings',
  warningPoints: 'warning-points',
  unobserved: 'unobserved',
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
const MINOR_ROADS = ['track', 'service', 'path', 'footway', 'cycleway', 'bridleway']
const POSSIBLY_DAMAGED = 'Possibly damaged'

// Widths of the three kinds of basemap road on the valley view, the mid view and close up.
const MAJOR_WIDTH = [3.6, 4.8, 9] as const
const MID_WIDTH = [2.4, 3.2, 6] as const
const MINOR_WIDTH = [2, 2.4, 4] as const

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

/** No `glyphs`, no `sprite`, no tile source: the style asks the network for nothing. */
export function valleyStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {},
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': MAP_COLORS.ground } },
    ],
  }
}

export function roadLayers(scale: number): LayerSpecification[] {
  const roadClass = ['coalesce', ['get', 'road_class'], '']
  return [
    {
      id: 'roads-minor',
      type: 'line',
      source: SOURCE.basemap,
      filter: ['in', roadClass, ['literal', MINOR_ROADS]],
      layout: FLAT,
      paint: {
        'line-color': MAP_COLORS.roadMinor,
        'line-dasharray': [3, 2],
        ...widthByZoom(scale, MINOR_WIDTH),
      },
    },
    {
      id: 'roads-mid',
      type: 'line',
      source: SOURCE.basemap,
      filter: ['!', ['in', roadClass, ['literal', [...MAJOR_ROADS, ...MINOR_ROADS]]]],
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.roadMid, ...widthByZoom(scale, MID_WIDTH) },
    },
    {
      id: 'roads-major',
      type: 'line',
      source: SOURCE.basemap,
      filter: ['in', roadClass, ['literal', MAJOR_ROADS]],
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.roadMajor, ...widthByZoom(scale, MAJOR_WIDTH) },
    },
  ] as LayerSpecification[]
}

/**
 * The damage layers, all invisible until the Copernicus layer is switched on. `revealMs` is
 * how long they take to fade in; the three kinds follow each other closely, the unobserved
 * road first and the closed sections last, so the eye ends on what the ranking is about.
 */
export function damageLayers(revealMs: number, scale: number): LayerSpecification[] {
  const possiblyDamaged = ['==', ['get', 'grade'], POSSIBLY_DAMAGED]
  const step = revealMs / 3
  const hiddenLine = (order: number) => ({
    'line-opacity': 0,
    'line-opacity-transition': { duration: revealMs, delay: order * step },
  })
  return [
    // The unobserved road stays a road of its own width: it is assumed open, so it must not
    // look like the worst thing on the map. It only changes from a solid line to a dashed
    // one. A dash drawn straight on the solid basemap line would not read as a dash, so a
    // gap in the ground colour goes under it first.
    {
      id: 'unobserved-gap',
      type: 'line',
      source: SOURCE.unobserved,
      layout: ROUND,
      paint: {
        'line-color': MAP_COLORS.ground,
        ...hiddenLine(0),
        ...widthByZoom(scale, MAJOR_WIDTH, 2),
      },
    },
    {
      id: 'unobserved-line',
      type: 'line',
      source: SOURCE.unobserved,
      layout: FLAT,
      paint: {
        'line-color': MAP_COLORS.unobserved,
        'line-dasharray': [1.6, 1.4],
        ...hiddenLine(0),
        ...widthByZoom(scale, MAJOR_WIDTH),
      },
    },
    {
      id: 'warnings-casing',
      type: 'line',
      source: SOURCE.warnings,
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.ground, ...hiddenLine(1), ...widthByZoom(scale, [8, 9, 14]) },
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
        ...widthByZoom(scale, [4.5, 5.5, 9]),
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
        ...widthByZoom(scale, [4.5, 5.5, 9]),
      },
    },
    // A damaged stretch is too short to see on the valley view, so each one carries a
    // warning triangle: filled for Damaged, an outline for Possibly damaged. A triangle and
    // not a dot, because dots on this map are places.
    {
      id: 'warning-marks',
      type: 'symbol',
      source: SOURCE.warningPoints,
      layout: {
        'icon-image': ['case', possiblyDamaged, WARNING_IMAGE.possible, WARNING_IMAGE.damaged],
        'icon-size': scale,
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
      paint: {
        'icon-opacity': 0,
        'icon-opacity-transition': { duration: revealMs, delay: step },
      },
    },
    {
      id: 'sections-casing',
      type: 'line',
      source: SOURCE.sections,
      layout: ROUND,
      paint: { 'line-color': MAP_COLORS.ground, ...hiddenLine(2), ...widthByZoom(scale, [9, 10, 15]) },
    },
    {
      id: 'sections-line',
      type: 'line',
      source: SOURCE.sections,
      layout: ROUND,
      paint: {
        'line-color': MAP_COLORS.destroyed,
        ...hiddenLine(2),
        ...widthByZoom(scale, [5.5, 6.5, 10]),
      },
    },
  ] as LayerSpecification[]
}

export const PICKED_LAYER = 'section-picked'

/** Matches the one section with this id; an empty id matches none. */
export function pickedFilter(sectionId: string | null): FilterSpecification {
  return ['==', ['get', 'id'], sectionId ?? '']
}

/** A wide soft line under the picked section, in the colour of what rebuilding it gives. */
export function pickedLayer(scale: number): LayerSpecification {
  return {
    id: PICKED_LAYER,
    type: 'line',
    source: SOURCE.sections,
    filter: pickedFilter(null),
    layout: ROUND,
    paint: {
      'line-color': MAP_COLORS.picked,
      'line-blur': 3,
      ...widthByZoom(scale, [16, 18, 26]),
    },
  } as LayerSpecification
}
