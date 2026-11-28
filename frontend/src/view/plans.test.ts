import { expect, test } from 'vitest'
import type { IfRebuilt, Scenario } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { specScenario } from '../testing/specExample.ts'
import { defaultPlan, planChoices, planView } from './plans.ts'

const effect = (shorter: number, minutes: number, restored: number): IfRebuilt => ({
  residents_shorter_drive: shorter,
  minutes_saved_mean: minutes,
  residents_access_restored: restored,
})

function withPlans(): Scenario {
  const scenario = parseScenario(specScenario())
  const [first] = scenario.sections
  scenario.sections.push({ ...first, id: 's-02', rank: 2, length_m: 200 })
  scenario.repair_plans = {
    all_sections: { repairs: 2, length_m: 340, effect: effect(5, 2, 9) },
    plans: [
      { repairs: 1, section_ids: ['s-02'], length_m: 200, place_ids: [], effect: effect(0, 0, 9) },
      { repairs: 2, section_ids: ['s-01', 's-02'], length_m: 340, place_ids: [], effect: effect(5, 2, 9) },
    ],
  }
  return scenario
}

test('without plans in the file the switch offers nothing', () => {
  const scenario = parseScenario(specScenario())

  expect(planChoices(scenario)).toEqual([])
  expect(defaultPlan(scenario)).toBeNull()
  expect(planView(scenario, 1)).toBeNull()
})

test('the switch offers each plan, then all, and opens on the smallest full plan', () => {
  const scenario = withPlans()

  expect(planChoices(scenario)).toEqual([1, 2, 'all'])
  expect(defaultPlan(scenario)).toBe(2)
})

test('a plan carries the numbers of the file and says when it equals rebuilding all', () => {
  const scenario = withPlans()

  expect(planView(scenario, 1)).toMatchObject({ lengthM: 200, sameAsAll: false, sectionIds: ['s-02'] })
  expect(planView(scenario, 2)).toMatchObject({ lengthM: 340, sameAsAll: true })
  expect(planView(scenario, 'all')).toMatchObject({ repairs: 2, lengthM: 340, sameAsAll: true })
  expect(planView(scenario, 7)).toBeNull()
})
