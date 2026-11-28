import type { LayerSpecification } from 'maplibre-gl'
import { expect, test } from 'vitest'
import {
  DAMAGE_OPACITY,
  FOCUS_DIM,
  LANDING,
  MAP_COLORS,
  PICKED_LAYER,
  REBUILT_DASH_LAYER,
  REBUILT_LAYERS,
  SOURCE,
  WARNING_IMAGE,
  WARNING_OPACITY,
  damageLayers,
  damageOpacity,
  drawProgress,
  storyFilter,
  pickedLayer,
  pickedLayers,
  rebuiltDashLayer,
  rebuiltGradient,
  rebuiltGradients,
  roadLayers,
  roadOpacity,
  signLanding,
  storyStyle,
  valleyStyle,
} from './mapStyle.ts'

type Paint = Record<string, unknown>

function paintOf(layer: object): Paint {
  return (layer as { paint?: Paint }).paint ?? {}
}

// The layer switch drives the map through DAMAGE_OPACITY. A damage layer missing from it
// would stay hidden for ever; one listed with the wrong property would never appear.
test('every damage layer is switched by the layer control, and starts invisible', () => {
  const layers = damageLayers(320, 1)

  expect(layers.map((layer) => layer.id).toSorted()).toEqual(Object.keys(DAMAGE_OPACITY).toSorted())
  for (const layer of layers) {
    for (const property of DAMAGE_OPACITY[layer.id]) {
      expect(paintOf(layer)[property], `${layer.id} ${property}`).toBe(0)
    }
  }
})

test('the roads of the basemap are not part of the damage layer', () => {
  const roadIds = roadLayers(1).map((layer) => layer.id)

  expect(roadIds).toEqual([
    'roads-minor',
    'roads-mid',
    'roads-tertiary',
    'roads-major-casing',
    'roads-major',
  ])
  expect(roadIds.filter((id) => id in DAMAGE_OPACITY)).toEqual([])
})

// A real network has thousands of roads: the main ones clearly visible but thin, on a
// casing; tertiary thinner; local roads a hairline; tracks only close up.
test('the roads are drawn by class, thinnest for the most numerous', () => {
  const layers = roadLayers(1)
  const byId = (id: string) => layers.find((layer) => layer.id === id) ?? {}
  const valley = (id: string) => widths(byId(id))[0]

  expect(valley('roads-major')).toBe(3)
  expect(valley('roads-tertiary')).toBe(2)
  expect(valley('roads-mid')).toBe(1)
  expect(valley('roads-major')).toBeGreaterThan(valley('roads-tertiary'))
  expect(valley('roads-tertiary')).toBeGreaterThan(valley('roads-mid'))
  // Only the main roads have a casing.
  expect(paintOf(byId('roads-major-casing'))['line-color']).toBe(MAP_COLORS.roadCasing)
  expect(valley('roads-major-casing')).toBeGreaterThan(valley('roads-major'))
  expect((byId('roads-minor') as { minzoom?: number }).minzoom).toBeGreaterThanOrEqual(12)
})

test('with reduced motion the damage appears at once', () => {
  for (const layer of damageLayers(0, 1)) {
    for (const property of DAMAGE_OPACITY[layer.id]) {
      expect(paintOf(layer)[`${property}-transition`], layer.id).toEqual({ duration: 0, delay: 0 })
    }
  }
})

test('the highlight matches the story sections by their ids, and none without a story', () => {
  expect(storyFilter(['s-03', 's-07'])).toEqual(['in', ['get', 'id'], ['literal', ['s-03', 's-07']]])
  expect(storyFilter([])).toEqual(['in', ['get', 'id'], ['literal', []]])
  expect((pickedLayer(1) as { filter?: unknown }).filter).toEqual(storyFilter([]))
})

// 'line-width' is ['interpolate', ['linear'], ['zoom'], 9, low, 12, mid, 15, high].
function widths(layer: object): number[] {
  const stops = paintOf(layer)['line-width'] as unknown[]
  return [stops[4], stops[6], stops[8]] as number[]
}

test('every road line grows with the interface scale', () => {
  const base = roadLayers(1).map(widths)
  const larger = roadLayers(1.25).map(widths)

  expect(larger).toEqual(base.map((line) => line.map((width) => width * 1.25)))
  expect(Math.min(...base.flat())).toBeGreaterThanOrEqual(1)
})

// Dots on this map are places, so a damaged stretch is marked with a sign of its own.
test('a damaged stretch carries a warning sign, a white one when only possibly damaged', () => {
  const marks = damageLayers(320, 1).find((layer) => layer.id === 'warning-marks')

  expect(marks?.type).toBe('symbol')
  expect((marks as { layout: Record<string, unknown> }).layout['icon-image']).toEqual([
    'case',
    ['==', ['get', 'grade'], 'Possibly damaged'],
    WARNING_IMAGE.possible,
    WARNING_IMAGE.damaged,
  ])
})

// The ground is painted by CSS under a transparent canvas; the style itself stays empty and
// asks the network for nothing.
test('the style has no background, no glyphs, no sprite and no source of its own', () => {
  const style = valleyStyle()

  expect(style.layers).toEqual([])
  expect(style.sources).toEqual({})
  expect(style).not.toHaveProperty('glyphs')
  expect(style).not.toHaveProperty('sprite')
})

function allLayers(): LayerSpecification[] {
  return [
    ...roadLayers(1),
    ...damageLayers(320, 1),
    pickedLayer(1),
    ...pickedLayers(1),
    rebuiltDashLayer(1),
  ]
}

// The detour board has no glow: separation comes from crisp outlines.
test('no line on the map is blurred', () => {
  for (const layer of allLayers()) {
    expect(paintOf(layer), layer.id).not.toHaveProperty('line-blur')
  }
})

test('the roads are pale grey on asphalt, the closure red, warnings and the rebuild yellow', () => {
  expect(MAP_COLORS.ground).toBe('#2b2f36')
  expect(MAP_COLORS.destroyed).toBe('#d52b1e')
  expect(MAP_COLORS.warning).toBe('#ffc800')
  expect(MAP_COLORS.rebuilt).toBe('#ffc800')
  const colour = (id: string) =>
    paintOf(allLayers().find((layer) => layer.id === id) ?? {})['line-color']
  expect(colour('roads-major')).toBe('#dfe1e5')
  expect(colour('sections-line')).toBe(MAP_COLORS.destroyed)
  expect(colour('sections-edge')).toEqual(storyStyle([], 1)['sections-edge']['line-color'])
  expect(colour('warnings-line')).toBe(MAP_COLORS.warning)
  expect(colour(PICKED_LAYER)).toBe(MAP_COLORS.signal)
})

test('the rebuild is in its colour up to its progress and absent after it', () => {
  expect(rebuiltGradient(0.4)).toEqual([
    'step',
    ['line-progress'],
    'rgba(255, 200, 0, 1)',
    0.4,
    'rgba(255, 200, 0, 0)',
  ])
  expect(rebuiltGradient(-1)[3]).toBe(0)
  // Finished: the whole line, both round ends included, in that colour.
  expect(rebuiltGradient(1, MAP_COLORS.black)).toEqual([
    'interpolate',
    ['linear'],
    ['line-progress'],
    0,
    'rgba(17, 17, 17, 1)',
    1,
    'rgba(17, 17, 17, 1)',
  ])
})

test('the yellow edges and dark body of the rebuilt road move together, from nothing', () => {
  const gradients = rebuiltGradients(0.25)
  expect(Object.keys(gradients).toSorted()).toEqual([...REBUILT_LAYERS].toSorted())
  for (const gradient of Object.values(gradients)) expect(gradient[3]).toBe(0.25)

  for (const id of REBUILT_LAYERS) {
    const layer = pickedLayers(1).find((candidate) => candidate.id === id)
    expect(paintOf(layer ?? {})['line-gradient'], id).toEqual(
      rebuiltGradient(0, id === 'picked-rebuilt' ? MAP_COLORS.laneBody : MAP_COLORS.rebuilt),
    )
  }
})

// The story sections are drawn again from their own source, red; the roads already rebuilt
// from theirs; the one being drawn from a source of its own, the only one with line
// metrics, which line-gradient needs.
test('the story, the drawn roads and the road being drawn each have their own source', () => {
  const layers = pickedLayers(1)
  const sources = Object.fromEntries(
    layers.map((layer) => [layer.id, (layer as { source?: string }).source]),
  )

  expect(sources).toEqual({
    'picked-casing': SOURCE.picked,
    'picked-edge': SOURCE.picked,
    'picked-line': SOURCE.picked,
    'rebuilt-done-casing': SOURCE.rebuilt,
    'rebuilt-done': SOURCE.rebuilt,
    'picked-rebuilt-casing': SOURCE.drawing,
    'picked-rebuilt': SOURCE.drawing,
  })
  expect(paintOf(layers[2])['line-color']).toBe(MAP_COLORS.destroyed)
  // A drawn road looks like the end of the draw: yellow edges, dark body.
  expect(paintOf(layers[3])['line-color']).toBe(MAP_COLORS.rebuilt)
  expect(paintOf(layers[4])['line-color']).toBe(MAP_COLORS.laneBody)
  expect(widths(layers[3])).toEqual(widths(layers[5]))
  expect(widths(layers[4])).toEqual(widths(layers[6]))
})

// A dash on a source with line metrics is drawn as hatching, so the centre dash of the
// provisional roads comes from the source of the drawn roads, which has none.
test('the centre dash of the road is yellow, dashed, on the drawn roads, hidden at first', () => {
  const layer = rebuiltDashLayer(1)
  expect(layer.id).toBe(REBUILT_DASH_LAYER)
  expect((layer as { source?: string }).source).toBe(SOURCE.rebuilt)
  const dash = paintOf(layer)
  expect(dash['line-color']).toBe(MAP_COLORS.rebuilt)
  expect(dash).toHaveProperty('line-dasharray')
  expect(dash['line-opacity']).toBe(0)
})

// The rebuilt road covers the closure under it, and its yellow edges stay visible.
test('the provisional road covers the closed section under it', () => {
  const byId = (id: string) => widths(pickedLayers(1).find((layer) => layer.id === id) ?? {})
  const outer = byId('picked-rebuilt-casing')
  const body = byId('picked-rebuilt')
  const closure = byId('picked-casing')
  outer.forEach((width, index) => {
    expect(width).toBeGreaterThanOrEqual(closure[index])
    expect((width - body[index]) / 2).toBeGreaterThanOrEqual(2.5)
  })
  // On the focused view (zoom 12) the rebuilt road is at least 9 px wide.
  expect(outer[1]).toBeGreaterThanOrEqual(9)
})

test('the draw eases out from nothing to the whole line and stays there', () => {
  expect(drawProgress(-100, 900)).toBe(0)
  expect(drawProgress(0, 900)).toBe(0)
  expect(drawProgress(450, 900)).toBeGreaterThan(0.5)
  expect(drawProgress(900, 900)).toBe(1)
  expect(drawProgress(5000, 900)).toBe(1)
  expect(drawProgress(0, 0)).toBe(1)
})

test('the damage is hidden with the layer off, full with it on, dimmed around a pick', () => {
  const layers = Object.keys(DAMAGE_OPACITY)

  expect(Object.values(damageOpacity(false, false))).toEqual(layers.map(() => 0))
  expect(Object.values(damageOpacity(false, true))).toEqual(layers.map(() => 0))
  // Warnings are context: muted even with nothing picked; the rest at full strength.
  const on = damageOpacity(true, false)
  for (const layer of layers) {
    const muted = layer.startsWith('warning') && layer !== 'warnings-casing'
    expect(on[layer], layer).toBe(muted ? WARNING_OPACITY : 1)
  }

  const focused = damageOpacity(true, true)
  expect(Object.keys(focused).toSorted()).toEqual(layers.toSorted())
  for (const coloured of [
    'unobserved-line',
    'warnings-line',
    'warning-marks',
    'sections-edge',
    'sections-line',
  ]) {
    expect(focused[coloured], coloured).toBe(FOCUS_DIM.damage)
  }
  // A gap in the ground colour keeps cutting the road under it: dimmed, the road would show.
  for (const cut of ['unobserved-gap', 'warnings-casing', 'sections-casing']) {
    expect(focused[cut], cut).toBe(1)
  }
})

test('the basemap roads step back while a section is picked', () => {
  const ids = roadLayers(1).map((layer) => layer.id).toSorted()
  expect(Object.keys(roadOpacity(false)).toSorted()).toEqual(ids)

  expect(roadOpacity(false)['roads-major']).toBe(1)
  expect(roadOpacity(true)['roads-major']).toBe(FOCUS_DIM.roads)
})

// The damage lands in order: the unobserved road, the warnings, the closed sections.
test('the lines land one kind after the other, all within the landing time', () => {
  const layers = damageLayers(LANDING.linesMs, 1)
  const timing = (id: string) =>
    paintOf(layers.find((layer) => layer.id === id) ?? {})['line-opacity-transition'] as {
      duration: number
      delay: number
    }
  const order = ['unobserved-line', 'warnings-line', 'sections-line'].map((id) => timing(id).delay)
  expect(order).toEqual(order.toSorted((a, b) => a - b))
  expect(new Set(order).size).toBe(3)
  for (const id of ['unobserved-line', 'warnings-line', 'sections-line']) {
    expect(timing(id).delay + timing(id).duration).toBeLessThanOrEqual(LANDING.linesMs)
  }
})

test('the closure signs land in reverse rank order, the top one last, within 1.4 s', () => {
  const { delays, endMs } = signLanding(3)
  expect(delays).toEqual([
    LANDING.firstSignMs + 2 * LANDING.signGapMs,
    LANDING.firstSignMs + LANDING.signGapMs,
    LANDING.firstSignMs,
  ])
  expect(endMs).toBe(delays[0] + LANDING.stampMs)
  expect(endMs).toBeLessThan(1400)

  // A file with many sections lands them closer together, never later.
  const many = signLanding(12)
  expect(many.endMs).toBeLessThan(1400)
  expect(many.delays[0]).toBeGreaterThan(many.delays[11])
  expect(signLanding(1)).toEqual({ delays: [LANDING.firstSignMs], endMs: LANDING.firstSignMs + LANDING.stampMs })
  expect(signLanding(0).delays).toEqual([])
})

// One closure carries the screen: the story section a wide red closure with a white edge;
// every other destroyed section a short red stroke, still visibly destroyed.
test('only the story section is a wide closure; every other one a red stroke', () => {
  const style = storyStyle(['s-02', 's-05'], 1)
  const isStory = ['in', ['get', 'id'], ['literal', ['s-02', 's-05']]]
  expect(style['sections-line']['line-color']).toBe(MAP_COLORS.destroyed)
  expect(style['sections-edge']['line-color']).toEqual([
    'case',
    isStory,
    MAP_COLORS.white,
    MAP_COLORS.ground,
  ])
  // 'line-width' is ['interpolate', ['linear'], ['zoom'], 9, ['case', isStory, story, other], ...]
  const [, , , , valley] = style['sections-line']['line-width'] as unknown[]
  const [, condition, story, other] = valley as [string, unknown, number, number]
  expect(condition).toEqual(isStory)
  expect(story).toBeGreaterThan(other)
  expect(storyStyle([], 1)['sections-casing']['line-width']).toBeDefined()
})

// A real file has hundreds of warnings: thin muted lines, signs only close up.
test('warnings are thin and muted, their signs only close up', () => {
  const marks = damageLayers(320, 1).find((layer) => layer.id === 'warning-marks')
  expect((marks as { layout: Record<string, unknown> }).layout['icon-size']).toBeLessThan(1)
  expect((marks as { minzoom?: number }).minzoom).toBeGreaterThanOrEqual(13)
  expect(WARNING_OPACITY).toBeLessThan(1)
  const line = damageLayers(320, 1).find((layer) => layer.id === 'warnings-line') ?? {}
  expect(widths(line)[0]).toBeLessThanOrEqual(2)
})
