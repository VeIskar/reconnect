import { expect, test } from 'vitest'
import type { IfRebuilt, Scenario } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { specScenario } from '../testing/specExample.ts'
import { defaultPlan, noSectionAloneReconnects, planChoices, planView, togetherNote } from './plans.ts'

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

test('a plan whose sections do nothing alone says so, and only then', () => {
  const scenario = withPlans()
  for (const section of scenario.sections) section.if_rebuilt = effect(0, 0, 0)
  const both = planView(scenario, 2)
  const one = planView(scenario, 1)

  expect(both && togetherNote(scenario, both)).toBe('Neither section helps alone.')
  expect(one && togetherNote(scenario, one)).toBeNull()

  scenario.sections.push({ ...scenario.sections[0], id: 's-03', rank: 3, if_rebuilt: effect(4, 1, 0) })
  const three = { ...both!, sectionIds: ['s-01', 's-02', 's-03'] }
  expect(togetherNote(scenario, three)).toBe('Two of the three sections help only together.')
})

test('the damage tab says no section alone reconnects anyone only when the file shows it', () => {
  const scenario = withPlans()
  for (const section of scenario.sections) section.if_rebuilt = effect(3, 2, 0)
  expect(noSectionAloneReconnects(scenario)).toBe(scenario.summary.residents_no_road_access > 0)

  scenario.sections[0].if_rebuilt = effect(0, 0, 5)
  expect(noSectionAloneReconnects(scenario)).toBe(false)
})
