import { expect, test } from 'vitest'
import scenarioSource from '../../../data/processed/scenario.json?raw'
import { parseScenario } from '../data/parse.ts'
import { DEFAULT_CONDITIONS } from './channels.ts'
import { compute, presetState } from './model.ts'
import { USE_CASES, findUseCase } from './useCases.ts'

// The use cases are the planner's presets plus conditions; their numbers come from the model,
// never typed in. The expected numbers below are the ones the static planner page shows.

const places = parseScenario(JSON.parse(scenarioSource)).places

test('three use cases in order, each with its label and sentence', () => {
  expect(USE_CASES.map((u) => [u.id, u.label, u.sentence])).toEqual([
    [
      'wot-two-villages',
      'WOT: 2 cut-off villages, 7 days',
      'What two villages with no modelled road need for a week, before the road is back.',
    ],
    [
      'no-power',
      'No power, no mobile network',
      'Which channels still reach people when phones and power are down.',
    ],
    [
      'valley-wide',
      'Valley-wide flood',
      'Where people could stay if the whole valley is hit: what exists, capacity unknown.',
    ],
  ])
  for (const u of USE_CASES) expect(findUseCase(u.id)).toBe(u)
})

test('the WOT use case is the planner preset of two cut-off villages', () => {
  const wot = findUseCase('wot-two-villages')
  expect(wot.state).toEqual(presetState('cut-off-villages'))
  expect(wot.conditions).toEqual(DEFAULT_CONDITIONS)
  const r = compute(wot.state, places)
  expect(r.residentsInScope).toBe(410)
  expect(r.support.gap).toBe(22)
  expect(r.water.need).toBe(43050)
})

test('no-power sets power out and mobile down', () => {
  const u = findUseCase('no-power')
  expect(u.state).toEqual(presetState('cut-off-villages'))
  expect(u.conditions).toEqual({ ...DEFAULT_CONDITIONS, power: 'out', mobile: 'down' })
})

test('valley-wide is the planner preset', () => {
  const u = findUseCase('valley-wide')
  expect(u.state).toEqual(presetState('valley-wide'))
  expect(u.conditions).toEqual(DEFAULT_CONDITIONS)
  const r = compute(u.state, places)
  expect([r.shelter.gap, r.water.gap, r.support.gap]).toEqual([219, 193055, 360])
})
