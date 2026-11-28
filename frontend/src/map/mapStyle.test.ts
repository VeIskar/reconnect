import { expect, test } from 'vitest'
import {
  DAMAGE_OPACITY,
  WARNING_IMAGE,
  damageLayers,
  pickedFilter,
  pickedLayer,
  roadLayers,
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

  expect(roadIds).toHaveLength(3)
  expect(roadIds.filter((id) => id in DAMAGE_OPACITY)).toEqual([])
})

test('with reduced motion the damage appears at once', () => {
  for (const layer of damageLayers(0, 1)) {
    for (const property of DAMAGE_OPACITY[layer.id]) {
      expect(paintOf(layer)[`${property}-transition`], layer.id).toEqual({ duration: 0, delay: 0 })
    }
  }
})

test('the highlight matches the picked section by its id, and no section when none is picked', () => {
  expect(pickedFilter('s-03')).toEqual(['==', ['get', 'id'], 's-03'])
  expect(pickedFilter(null)).toEqual(['==', ['get', 'id'], ''])
  expect((pickedLayer(1) as { filter?: unknown }).filter).toEqual(pickedFilter(null))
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
  expect(Math.min(...base.flat())).toBeGreaterThanOrEqual(2)
})

// Dots on this map are places, so a damaged stretch is marked with a sign of its own.
test('a damaged stretch carries a warning sign, an outlined one when only possibly damaged', () => {
  const marks = damageLayers(320, 1).find((layer) => layer.id === 'warning-marks')

  expect(marks?.type).toBe('symbol')
  expect((marks as { layout: Record<string, unknown> }).layout['icon-image']).toEqual([
    'case',
    ['==', ['get', 'grade'], 'Possibly damaged'],
    WARNING_IMAGE.possible,
    WARNING_IMAGE.damaged,
  ])
})
