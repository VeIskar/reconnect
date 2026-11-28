import { beforeAll, expect, test } from 'vitest'
import scenarioSource from '../../../data/processed/scenario.json?raw'
import { parseScenario } from '../data/parse.ts'
import { LIMITS } from './limits.ts'
import { compute, delta, presetState, sanitize } from './model.ts'
import type { HelpState, Scope } from './types.ts'

// The port must give what the static planner gives (public/planner/src/model.js), number for
// number. The original is loaded as it ships and run side by side with the port.

const places = parseScenario(JSON.parse(scenarioSource)).places

let original: PlannerModelApi
beforeAll(async () => {
  const loaded = await import('../../public/planner/src/model.js')
  const api = loaded.default ?? globalThis.PlannerModel
  if (api === undefined) throw new Error('public/planner/src/model.js did not load')
  original = api
})

test("LIMITS equal the planner's", () => {
  expect(LIMITS).toEqual(original.LIMITS)
})

test('presets equal the planner', () => {
  expect(presetState('cut-off-villages')).toEqual(original.presetState('cut-off-villages'))
  expect(presetState('valley-wide')).toEqual(original.presetState('valley-wide'))
})

test('sanitize brings any input into range as the planner does', () => {
  const odd = {
    scope: 'nowhere',
    customPlaceIds: ['p-001', 'p-001', 7],
    affectedPct: Number.NaN,
    days: 99,
    waterLitresPerPersonDay: '12.6',
    supportPct: -3,
    waterStockLitres: Number.POSITIVE_INFINITY,
  } as unknown as Partial<HelpState>
  expect(sanitize(odd)).toEqual(original.sanitize(odd))
  expect(sanitize({})).toEqual(original.sanitize({}))
})

function grid(): HelpState[] {
  const base = presetState('cut-off-villages')
  const scopes: { scope: Scope; customPlaceIds: string[] }[] = [
    { scope: 'cut-off', customPlaceIds: [] },
    { scope: 'longer-or-cut-off', customPlaceIds: [] },
    { scope: 'all', customPlaceIds: [] },
    { scope: 'custom', customPlaceIds: [] },
    { scope: 'custom', customPlaceIds: ['p-001'] },
  ]
  const states: HelpState[] = []
  for (const scope of scopes)
    for (const affectedPct of [0, 30, 35, 100])
      for (const waterLitresPerPersonDay of [1, 15])
        for (const days of [1, 7])
          for (const waterStockLitres of [0, 25000])
            states.push({
              ...base,
              ...scope,
              affectedPct,
              waterLitresPerPersonDay,
              days,
              waterStockLitres,
            })
  return states
}

test('compute equals the planner on both presets and a grid of states', () => {
  const states = [presetState('cut-off-villages'), presetState('valley-wide'), ...grid()]
  expect(states).toHaveLength(162)
  for (const s of states) expect(compute(s, places)).toEqual(original.compute(s, places))
})

test('a scope with no need reads no-demand, never 100 % or NaN', () => {
  const none = compute({ ...presetState('cut-off-villages'), affectedPct: 0 }, places)
  expect(none.water).toMatchObject({
    need: 0,
    coveragePct: null,
    daysCovered: null,
    status: 'no-demand',
  })
  expect(none.shelter.status).toBe('no-demand')
  expect(none.support.status).toBe('no-demand')
})

test('delta equals the planner', () => {
  const before = compute(presetState('cut-off-villages'), places)
  const after = compute(presetState('valley-wide'), places)
  expect(delta(before, after)).toEqual(original.delta(before, after))
  expect(delta(null, after)).toBeNull()
})
