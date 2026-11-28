// What OpenStreetMap maps in the valley, from the static planner's snapshot of the data track
// (public/planner/data/snapshot.js; plannerSnapshot.test.ts keeps it equal to scenario.json).
// Only for the real file: the sample fixture carries the same scenario id, so the sample mark
// decides as well.

import snapshotSource from '../../public/planner/data/snapshot.js?raw'
import type { Scenario } from '../data/contract.ts'
import { isSampleData } from '../view/sections.ts'
import type { AreaFacts } from './types.ts'

type Snapshot = {
  scenario: { id: string }
  osm_counts: { groups: { id: string; items: { label: string; count: number }[] }[] }
}

const snapshot = JSON.parse(
  snapshotSource.slice(snapshotSource.indexOf('{'), snapshotSource.lastIndexOf('}') + 1),
) as Snapshot

const NOTE =
  'OpenStreetMap, state of 1 January 2024. Capacity unknown for every type; none is a confirmed place to stay. Mapped "shelters" are picnic and hiking shelters, not emergency shelters.'

export function areaFacts(scenario: Scenario): AreaFacts | null {
  if (isSampleData(scenario) || scenario.scenario.id !== snapshot.scenario.id) return null
  const group = snapshot.osm_counts.groups.find((g) => g.id === 'could-host')
  if (group === undefined) return null
  return {
    couldHost: group.items.map((item) => ({ label: item.label, count: item.count })),
    note: NOTE,
  }
}
