import { expect, test } from 'vitest'
import { specBasemap, specScenario } from '../testing/specExample.ts'
import { ContractError, parseBasemap, parseScenario } from './parse.ts'

type Document = Record<string, unknown>

function scenarioWith(change: (document: Document) => void): Document {
  const document = specScenario() as Document
  change(document)
  return document
}

function firstOf(document: Document, key: string): Document {
  return (document[key] as Document[])[0]
}

test('the SPEC example passes unchanged', () => {
  expect(parseScenario(specScenario())).toEqual(specScenario())
})

test('a summary number that is missing is reported with its path', () => {
  const document = scenarioWith((draft) => {
    delete (draft.summary as Document).extra_minutes_mean
  })

  expect(() => parseScenario(document)).toThrow(ContractError)
  expect(() => parseScenario(document)).toThrow('summary.extra_minutes_mean: expected a number')
})

test('a number written as text is not accepted', () => {
  const document = scenarioWith((draft) => {
    const ifRebuilt = firstOf(draft, 'sections').if_rebuilt as Document
    ifRebuilt.residents_shorter_drive = '620'
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.sections[0].if_rebuilt.residents_shorter_drive: expected a number',
  )
})

test('an access value outside the contract is reported', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'places').access = 'cut off'
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.places[0].access: expected "unchanged", "longer" or "none"',
  )
})

test('a section whose source is not listed cannot open an evidence card', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'sections').source_id = 'ems-aoi03-del'
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.sections[0].source_id: expected an id listed in sources, not "ems-aoi03-del"',
  )
})

test('a section that names an unknown place is reported', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'sections').place_ids = ['p-017', 'p-999']
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.sections[0].place_ids: expected ids listed in places, not "p-999"',
  )
})

test('a geometry that is not a line of two points is reported', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'unobserved').geometry = { type: 'LineString', coordinates: [[16.86, 50.35]] }
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.unobserved[0].geometry: expected a LineString of at least two [lon, lat] points',
  )
})

test('the SPEC basemap example passes unchanged', () => {
  expect(parseBasemap(specBasemap())).toEqual(specBasemap())
})

test('a basemap that is not a FeatureCollection is reported', () => {
  expect(() => parseBasemap({ type: 'Feature', geometry: null })).toThrow(
    'basemap document: expected a GeoJSON FeatureCollection',
  )
})

// s-009 of the real scenario.json: a run of Destroyed segments that branches (PR #4).
const branching = {
  type: 'MultiLineString',
  coordinates: [
    [
      [16.935644, 50.307142],
      [16.935548, 50.307258],
      [16.935524, 50.307298],
    ],
    [
      [16.935644, 50.307142],
      [16.935597, 50.30713],
    ],
  ],
}

test('a branching section, written as a MultiLineString, is accepted unchanged', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'sections').geometry = branching
  })

  expect(parseScenario(document).sections[0].geometry).toEqual(branching)
})

test('a section part with a single point is reported with its path', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'sections').geometry = { type: 'MultiLineString', coordinates: [[[16.9, 50.3]]] }
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.sections[0].geometry: expected a MultiLineString whose every part has at least two [lon, lat] points',
  )
})

test('a warning must still be a single LineString', () => {
  const document = scenarioWith((draft) => {
    firstOf(draft, 'warnings').geometry = branching
  })

  expect(() => parseScenario(document)).toThrow(
    'scenario document.warnings[0].geometry: expected a LineString of at least two [lon, lat] points',
  )
})
