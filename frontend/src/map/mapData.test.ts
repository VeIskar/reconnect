import { expect, test } from 'vitest'
import type { DemoData } from '../data/contract.ts'
import { parseBasemap, parseScenario } from '../data/parse.ts'
import { specBasemap, specScenario } from '../testing/specExample.ts'
import { sectionViews } from '../view/sections.ts'
import {
  boundsOf,
  damageCollections,
  focusPoints,
  labelledUnobserved,
  midpoint,
  overviewPoints,
} from './mapData.ts'

function specData(): DemoData {
  return { scenario: parseScenario(specScenario()), basemap: parseBasemap(specBasemap()) }
}

test('bounds run from the south-west corner to the north-east corner', () => {
  expect(
    boundsOf([
      [16.874, 50.343],
      [16.66, 50.43],
      [16.85, 50.25],
    ]),
  ).toEqual([16.66, 50.25, 16.874, 50.43])
})

// In the SPEC example the hospital is the westernmost and northernmost point, Kletno the
// southernmost, and the one basemap road reaches furthest east.
test('the overview holds the roads, the hospital and every place', () => {
  expect(boundsOf(overviewPoints(specData()))).toEqual([16.66, 50.25, 16.874, 50.43])
})

test('a road in several parts and a road with no geometry do not break the overview', () => {
  const data = specData()
  data.basemap.features.push(
    {
      type: 'Feature',
      properties: { road_class: 'track' },
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          [
            [16.9, 50.3],
            [16.95, 50.31],
          ],
          [
            [16.6, 50.2],
            [16.61, 50.21],
          ],
        ],
      },
    },
    { type: 'Feature', properties: null, geometry: null },
  )

  expect(boundsOf(overviewPoints(data))).toEqual([16.6, 50.2, 16.95, 50.43])
})

test('the midpoint of a straight line is its middle', () => {
  expect(
    midpoint({
      type: 'LineString',
      coordinates: [
        [16.8, 50.2],
        [16.8, 50.4],
      ],
    }),
  ).toEqual([16.8, 50.3])
})

// Three points going north: 0.1 of a degree, then 0.3. Half the length is 0.2, which is
// 0.1 into the second step.
test('the midpoint is half way along the path, not the middle point of the list', () => {
  const [lon, lat] = midpoint({
    type: 'LineString',
    coordinates: [
      [16.8, 50.0],
      [16.8, 50.1],
      [16.8, 50.4],
    ],
  })

  expect(lon).toBe(16.8)
  expect(lat).toBeCloseTo(50.2, 9)
})

test('a line whose points coincide still has a midpoint', () => {
  expect(
    midpoint({
      type: 'LineString',
      coordinates: [
        [16.8, 50.2],
        [16.8, 50.2],
      ],
    }),
  ).toEqual([16.8, 50.2])
})

function unobservedRoad(id: string, name: string, northTo: number) {
  return {
    id,
    name,
    label: 'no observation',
    geometry: {
      type: 'LineString' as const,
      coordinates: [
        [16.8, 50.0],
        [16.8, northTo],
      ] as [number, number][],
    },
  }
}

test('one road cut into pieces gets one label, on its longest piece', () => {
  const scenario = specData().scenario
  scenario.unobserved = [
    unobservedRoad('u-01', 'Road 392', 50.01),
    unobservedRoad('u-02', 'Road 392', 50.3),
    unobservedRoad('u-03', 'Road 392', 50.02),
  ]

  expect(labelledUnobserved(scenario, 3).map((road) => road.id)).toEqual(['u-02'])
})

test('labels go to the longest unobserved roads first and stop at the limit', () => {
  const scenario = specData().scenario
  scenario.unobserved = [
    unobservedRoad('u-01', 'Short road', 50.01),
    unobservedRoad('u-02', 'Long road', 50.3),
    unobservedRoad('u-03', 'Middle road', 50.1),
  ]

  expect(labelledUnobserved(scenario, 2).map((road) => road.id)).toEqual(['u-02', 'u-03'])
})

test('the damage sources keep the id and the grade of each feature', () => {
  const damage = damageCollections(specData().scenario)

  expect(damage.sections.features.map((feature) => feature.properties)).toEqual([
    { id: 's-01', grade: 'Destroyed' },
  ])
  expect(damage.warnings.features.map((feature) => feature.properties)).toEqual([
    { id: 'w-01', grade: 'Damaged' },
  ])
  expect(damage.unobserved.features.map((feature) => feature.properties)).toEqual([{ id: 'u-01' }])
})

// The warning of the SPEC example runs from [16.879, 50.343] to [16.878, 50.344].
test('each warning gets a dot at the middle of its line', () => {
  const [dot] = damageCollections(specData().scenario).warningPoints.features

  expect(dot.properties).toEqual({ id: 'w-01', grade: 'Damaged' })
  expect(dot.geometry.coordinates[0]).toBeCloseTo(16.8785, 9)
  expect(dot.geometry.coordinates[1]).toBeCloseTo(50.3435, 9)
})

// Section s-01 of the SPEC example lies at about [16.874, 50.272]; behind it are Stara
// Morawa at [16.87, 50.26] and Kletno at [16.85, 50.25].
test('the camera holds the picked section and the places behind it', () => {
  const [view] = sectionViews(specData().scenario)

  expect(boundsOf(focusPoints(view))).toEqual([16.85, 50.25, 16.874, 50.272])
})
