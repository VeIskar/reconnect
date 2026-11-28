import { expect, test } from 'vitest'
import snapshotSource from '../../public/planner/data/snapshot.js?raw'
import scenarioSource from '../../../data/processed/scenario.json?raw'

// The civil support planner in public/planner/ is a static copy that carries its own snapshot
// of the data track (DECISIONS.md, Event: web). Its places, summary and sections must stay what
// data/processed/scenario.json says. When this fails, rebuild the snapshot in the prototype and
// copy it again.

type Place = {
  id: string
  name: string
  residents: number
  lon: number
  lat: number
  access: string
  minutes_before: number | null
  minutes_after: number | null
}
type Section = { id: string; name: string; grade: string; length_m: number }

const snapshot = JSON.parse(
  snapshotSource.slice(snapshotSource.indexOf('{'), snapshotSource.lastIndexOf('}') + 1),
) as { places: Place[]; recovery_summary: unknown; sections: Section[] }
const scenario = JSON.parse(scenarioSource) as {
  places: Place[]
  summary: unknown
  sections: Section[]
}

const placeFields = (p: Place): Place => ({
  id: p.id,
  name: p.name,
  residents: p.residents,
  lon: p.lon,
  lat: p.lat,
  access: p.access,
  minutes_before: p.minutes_before,
  minutes_after: p.minutes_after,
})
const sectionFields = (s: Section): Section => ({
  id: s.id,
  name: s.name,
  grade: s.grade,
  length_m: s.length_m,
})

test('planner snapshot places equal data/processed/scenario.json', () => {
  expect(snapshot.places).toEqual(scenario.places.map(placeFields))
})

test('planner snapshot summary equals data/processed/scenario.json', () => {
  expect(snapshot.recovery_summary).toEqual(scenario.summary)
})

test('planner snapshot sections equal data/processed/scenario.json', () => {
  expect(snapshot.sections.map(sectionFields)).toEqual(scenario.sections.map(sectionFields))
})
