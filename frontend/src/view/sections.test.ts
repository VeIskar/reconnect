import { expect, test } from 'vitest'
import type { Scenario, Section } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { specScenario } from '../testing/specExample.ts'
import { isSampleData, observation, sectionViews, titleWithoutSampleMark } from './sections.ts'

function scenarioWith(change: (scenario: Scenario) => void): Scenario {
  const scenario = parseScenario(specScenario())
  change(scenario)
  return scenario
}

function sectionLike(base: Section, id: string, rank: number, sourceId: string): Section {
  return { ...base, id, rank, name: `Section ${id}`, source_id: sourceId, place_ids: [] }
}

test('sections come in rank order, whatever order the file lists them in', () => {
  const scenario = scenarioWith((draft) => {
    const [first] = draft.sections
    draft.sections = [
      sectionLike(first, 's-03', 2, 'ems-aoi18-gra'),
      first,
      sectionLike(first, 's-02', 3, 'ems-aoi18-gra'),
    ]
  })

  expect(sectionViews(scenario).map((view) => view.section.id)).toEqual(['s-01', 's-03', 's-02'])
})

test('ordering the sections leaves the scenario as it was loaded', () => {
  const scenario = scenarioWith((draft) => {
    const [first] = draft.sections
    draft.sections = [sectionLike(first, 's-02', 2, 'ems-aoi18-gra'), first]
  })

  sectionViews(scenario)

  expect(scenario.sections.map((section) => section.id)).toEqual(['s-02', 's-01'])
})

test('a section carries the source its source_id names, not the first one listed', () => {
  const scenario = scenarioWith((draft) => {
    draft.sections[0].source_id = 'ems-aoi18-gra'
  })

  const [view] = sectionViews(scenario)

  expect(view.source).toMatchObject({ id: 'ems-aoi18-gra', area: 'AOI18 Ladek Zdroj' })
})

test('a section carries the places behind it, in the order of place_ids', () => {
  const scenario = scenarioWith((draft) => {
    draft.sections[0].place_ids = ['p-021', 'p-017']
  })

  const [view] = sectionViews(scenario)

  expect(view.places.map((place) => place.name)).toEqual(['Kletno', 'Stara Morawa'])
})

test('a title ending in "(sample data)" marks the fixture', () => {
  const fixture = scenarioWith((draft) => {
    draft.scenario.title = 'Flood, Klodzko valley, September 2024 (sample data)'
  })

  expect(isSampleData(fixture)).toBe(true)
  expect(titleWithoutSampleMark(fixture)).toBe('Flood, Klodzko valley, September 2024')
})

test('the title of the SPEC example is not sample data and is shown whole', () => {
  const real = parseScenario(specScenario())

  expect(isSampleData(real)).toBe(false)
  expect(titleWithoutSampleMark(real)).toBe('Flood, Klodzko valley, September 2024')
})

test('the observation names each activation, sensor and date once', () => {
  const scenario = scenarioWith((draft) => {
    draft.sources[1].sensor = 'WorldView-3'
    draft.sources[1].acquired = '2024-09-23T10:12:00'
  })

  expect(observation(scenario)).toEqual({
    providers: ['Copernicus Emergency Management Service'],
    activations: ['EMSR756'],
    sensors: ['GeoEye-1', 'WorldView-3'],
    dates: ['2024-09-25', '2024-09-23'],
  })
})
