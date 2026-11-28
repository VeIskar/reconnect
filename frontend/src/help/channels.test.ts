import { beforeAll, expect, test } from 'vitest'
import { DEFAULT_CONDITIONS, rankChannels } from './channels.ts'
import type { Conditions, RatedChannel } from './types.ts'

// The port must rate and order the channels as the static planner does
// (public/planner/src/guidance.js), with the same reasons word for word.

let original: PlannerGuidanceApi
beforeAll(async () => {
  const loaded = await import('../../public/planner/src/guidance.js')
  const api = loaded.default ?? globalThis.PlannerGuidance
  if (api === undefined) throw new Error('public/planner/src/guidance.js did not load')
  original = api
})

const PRINTED_NAME = 'Printed notices at places to stay, water points and shops'

// Every field the tab shows, as the original gives it, with one exception: the name of
// `printed`. The original says "shelters"; in the valley OSM "shelters" are picnic and hiking
// shelters, so the tab says "places to stay" (DESIGN.md "Text").
const shown = (c: RatedChannel): RatedChannel => ({
  id: c.id,
  name: c.id === 'printed' ? PRINTED_NAME : c.name,
  example: c.example,
  kind: c.kind,
  status: c.status,
  reasons: c.reasons,
})

test("DEFAULT_CONDITIONS equal the planner's", () => {
  expect(DEFAULT_CONDITIONS).toEqual(original.DEFAULT_CONDITIONS)
})

test('rankChannels equals the planner', () => {
  const cutOff = { all: 2, half: 1, none: 0 }
  let cases = 0
  for (const power of ['on', 'out'] as const)
    for (const mobile of ['working', 'patchy', 'down'] as const)
      for (const internet of ['working', 'down'] as const)
        for (const cutOffPlaces of Object.values(cutOff))
          for (const hasSite of [true, false]) {
            const conditions: Conditions = { power, mobile, internet, phase: 'response' }
            const context = { placesInScope: 2, cutOffPlaces, supportNeed: 62, hasSite }
            const ported = rankChannels(conditions, context)
            expect(ported).toEqual(original.rankChannels(conditions, context).map(shown))
            expect(ported.find((c) => c.id === 'printed')?.name).toBe(PRINTED_NAME)
            cases += 1
          }
  expect(cases).toBe(72)
})

test('a channel keeps only what the tab shows', () => {
  const [first] = rankChannels(DEFAULT_CONDITIONS, {
    placesInScope: 0,
    cutOffPlaces: 0,
    supportNeed: 0,
    hasSite: false,
  })
  expect(Object.keys(first).sort()).toEqual(['example', 'id', 'kind', 'name', 'reasons', 'status'])
})

test('everything down and every place cut off: vehicles not usable, foot limited, with reasons', () => {
  const ranked = rankChannels(
    { power: 'out', mobile: 'down', internet: 'down', phase: 'response' },
    { placesInScope: 2, cutOffPlaces: 2, supportNeed: 62, hasSite: true },
  )
  const byId = new Map(ranked.map((c) => [c.id, c]))
  expect(byId.get('loudspeaker')?.status).toBe('not-usable')
  expect(byId.get('door-to-door')?.status).toBe('limited')
  expect(byId.get('door-to-door')?.reasons).toContain(
    '2 of 2 places in scope have no road access in the Recovery model. Only on foot there.',
  )
  for (const c of ranked) expect(c.reasons.length).toBeGreaterThan(0)
})
