import { expect, test } from 'vitest'
import type { DemoData, LonLat, Place, Section } from '../data/contract.ts'
import { parseBasemap, parseScenario } from '../data/parse.ts'
import { specBasemap, specScenario } from '../testing/specExample.ts'
import { sectionViews } from '../view/sections.ts'
import {
  boundsOf,
  coveredBottom,
  damageCollections,
  focusPoints,
  labelledUnobserved,
  midpoint,
  overviewPoints,
  rebuiltNote,
  sectionCollection,
  placeDetail,
  roadBack,
  sectionBadge,
  sectionTag,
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

// The overview frames the damage: the hospital, every place and every destroyed section.
test('the overview frames the hospital, the places and the destroyed sections', () => {
  const { scenario } = specData()
  const points: LonLat[] = [
    [scenario.target.lon, scenario.target.lat],
    ...scenario.places.map((place): LonLat => [place.lon, place.lat]),
    ...scenario.sections.flatMap((section) =>
      section.geometry.type === 'LineString'
        ? section.geometry.coordinates
        : section.geometry.coordinates.flat(),
    ),
  ]
  expect(boundsOf(overviewPoints(specData()))).toEqual(boundsOf(points))
})

// A real basemap runs far beyond the valley; the overview does not follow it there.
test('a road far from the damage does not widen the overview', () => {
  const data = specData()
  const before = boundsOf(overviewPoints(data))
  data.basemap.features.push({
    type: 'Feature',
    properties: { road_class: 'primary' },
    geometry: {
      type: 'LineString',
      coordinates: [
        [15.5, 49.5],
        [18.5, 51.5],
      ],
    },
  })

  expect(boundsOf(overviewPoints(data))).toEqual(before)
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
// Morawa at [16.87, 50.26] and Kletno at [16.85, 50.25]. The hospital is the westernmost
// and northernmost point, so it sets those two edges.
test('the camera holds the picked section, the places behind it and the hospital', () => {
  const { scenario } = specData()
  const [view] = sectionViews(scenario)
  const target: LonLat = [scenario.target.lon, scenario.target.lat]

  expect(boundsOf(focusPoints(view, target))).toEqual([target[0], 50.25, 16.874, target[1]])
})

test('a section source holds exactly the sections given, in their order', () => {
  const views = sectionViews(specData().scenario)
  const source = sectionCollection(views.map((view) => view.section).toReversed())

  expect(source.features.map((feature) => feature.properties.id)).toEqual(
    views.map((view) => view.section.id).toReversed(),
  )
  expect(source.features[0].geometry).toEqual(views.at(-1)?.section.geometry)
  expect(sectionCollection([]).features).toEqual([])
})

const place = (access: Place['access'], minutesAfter: number | null): Place => ({
  id: 'p',
  name: 'Kletno',
  residents: 1240,
  lon: 16.85,
  lat: 50.25,
  minutes_before: 41,
  minutes_after: minutesAfter,
  access,
})

// One short line under a place, straight from its fields; none for a place left as it was.
test('a place says in one line what the flood did to its drive', () => {
  expect(placeDetail(place('none', null), null)).toBe('Cut off · 1,240 estimated residents')
  expect(placeDetail(place('longer', 58), null)).toBe('58 min (was 41) · 1,240 estimated residents')
  expect(placeDetail(place('unchanged', 41), null)).toBeNull()
})

// Shown rebuilt, a place behind the story says it is reached through it; a place cut off
// says it has its road back only when the numbers say every cut-off place of the story does.
test('behind the story shown rebuilt, a place says what the rebuild gives it', () => {
  const back = { via: 'section 1', roadBack: true }
  const notBack = { via: 'the rebuilt road', roadBack: false }

  expect(placeDetail(place('none', null), back)).toBe('Road back · 1,240 estimated residents')
  expect(placeDetail(place('none', null), notBack)).toBe('Cut off · 1,240 estimated residents')
  expect(placeDetail(place('longer', 58), notBack)).toBe('Reached through the rebuilt road')
  expect(placeDetail(place('longer', 58), back)).toBe('Reached through section 1')
})

// The dot follows the line: a place that says "Road back" drops the no-entry disc; after the
// flood, or when the numbers do not say so, it keeps it.
test('only a place cut off whose road is back in the shown state wears the restored dot', () => {
  const back = { via: 'section 1', roadBack: true }
  const notBack = { via: 'the rebuilt road', roadBack: false }

  expect(roadBack(place('none', null), back)).toBe(true)
  expect(roadBack(place('none', null), notBack)).toBe(false)
  expect(roadBack(place('none', null), null)).toBe(false)
  expect(roadBack(place('longer', 58), back)).toBe(false)
})

test('road back is claimed only when the cut-off residents add up to the restored ones', () => {
  const cut = [place('none', null), { ...place('none', null), residents: 60 }, place('longer', 58)]

  expect(rebuiltNote(cut, 1300, 'x')).toEqual({ via: 'x', roadBack: true })
  expect(rebuiltNote(cut, 1240, 'x').roadBack).toBe(false)
  expect(rebuiltNote([place('longer', 58)], 0, 'x').roadBack).toBe(false)
})

// The tag names the section as the list does, by the place before the first comma.
test('the story tag names the section by the place before its first comma', () => {
  expect(sectionTag('Stronie Slaskie, junction of the roads to Stara Morawa and Kletno')).toBe(
    'Stronie Slaskie · road destroyed',
  )
  expect(sectionTag('Radochow')).toBe('Radochow · road destroyed')
  expect(sectionTag('')).toBe('Road destroyed')
})

// A rank on the map is a claim that the section helps on its own. Inside a story (a picked
// section or a repair plan) the story's signs carry no rank: the plan is a set, not an
// order. Outside it only a section whose rebuild alone gives something keeps its rank.
test('a section sign carries its rank only outside the story and only with an effect', () => {
  const [first] = specData().scenario.sections
  const effect = { residents_access_restored: 60, residents_shorter_drive: 0, minutes_saved_mean: 0 }
  const shorter = { residents_access_restored: 0, residents_shorter_drive: 620, minutes_saved_mean: 14 }
  const none = { residents_access_restored: 0, residents_shorter_drive: 0, minutes_saved_mean: 0 }
  const section = (rank: number, if_rebuilt: Section['if_rebuilt']): Section => ({
    ...first,
    id: `s${rank}`,
    rank,
    if_rebuilt,
  })

  expect(sectionBadge(section(3, effect), [])).toBe(3)
  expect(sectionBadge(section(4, shorter), ['s1'])).toBe(4)
  expect(sectionBadge(section(3, effect), ['s1', 's3'])).toBeNull()
  expect(sectionBadge(section(11, none), [])).toBeNull()
  expect(sectionBadge(section(11, none), ['s11'])).toBeNull()
})

// The Present caption band lies over the bottom of the map; the camera must keep clear of it.
test('a band over the bottom of the map covers as much as it reaches in, nothing beside it counts', () => {
  const map = { top: 112, bottom: 720, left: 0, right: 900 }

  expect(coveredBottom(map, [])).toBe(0)
  // The Present band: fixed to the bottom, across the map.
  expect(coveredBottom(map, [{ top: 605, bottom: 720, left: 0, right: 900 }])).toBe(115)
  // Beside the map (over the panel): it covers nothing of the map.
  expect(coveredBottom(map, [{ top: 300, bottom: 720, left: 900, right: 1280 }])).toBe(0)
  // Below the map: nothing either.
  expect(coveredBottom(map, [{ top: 720, bottom: 800, left: 0, right: 900 }])).toBe(0)
  // The deepest of two counts.
  expect(
    coveredBottom(map, [
      { top: 650, bottom: 720, left: 0, right: 900 },
      { top: 600, bottom: 720, left: 100, right: 400 },
    ]),
  ).toBe(120)
})
