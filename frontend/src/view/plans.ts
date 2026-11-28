import type { IfRebuilt, Scenario } from '../data/contract.ts'

/** Which repair plan the screen shows: k repairs, or every destroyed section. */
export type PlanChoice = number | 'all'

/** What the map and the answer band need of one plan; every number is the file's. */
export type PlanView = {
  choice: PlanChoice
  repairs: number
  sectionIds: string[]
  placeIds: string[]
  lengthM: number
  effect: IfRebuilt
  /** True when this plan gives as much as rebuilding every destroyed section. */
  sameAsAll: boolean
}

function sameEffect(a: IfRebuilt, b: IfRebuilt): boolean {
  return (
    a.residents_access_restored === b.residents_access_restored &&
    a.residents_shorter_drive === b.residents_shorter_drive &&
    a.minutes_saved_mean === b.minutes_saved_mean
  )
}

/** The choices the switch offers: each plan of the file, then "all". Empty without plans. */
export function planChoices(scenario: Scenario): PlanChoice[] {
  const plans = scenario.repair_plans?.plans ?? []
  return plans.length === 0 ? [] : [...plans.map((plan) => plan.repairs), 'all']
}

/** The plan the screen opens on: the smallest one that gives as much as rebuilding all. */
export function defaultPlan(scenario: Scenario): PlanChoice | null {
  const plans = scenario.repair_plans
  if (plans === undefined || plans.plans.length === 0) return null
  const full = plans.plans.find((plan) => sameEffect(plan.effect, plans.all_sections.effect))
  return (full ?? plans.plans[plans.plans.length - 1]).repairs
}

/** One plan as the screen draws it; null when the file has no such plan. */
export function planView(scenario: Scenario, choice: PlanChoice): PlanView | null {
  const plans = scenario.repair_plans
  if (plans === undefined) return null
  if (choice === 'all') {
    const affected = scenario.places.filter((place) => place.access !== 'unchanged')
    return {
      choice,
      repairs: scenario.sections.length,
      sectionIds: scenario.sections.map((section) => section.id),
      placeIds: affected.map((place) => place.id),
      lengthM: plans.all_sections.length_m,
      effect: plans.all_sections.effect,
      sameAsAll: true,
    }
  }
  const plan = plans.plans.find((candidate) => candidate.repairs === choice)
  if (plan === undefined) return null
  return {
    choice,
    repairs: plan.repairs,
    sectionIds: plan.section_ids,
    placeIds: plan.place_ids,
    lengthM: plan.length_m,
    effect: plan.effect,
    sameAsAll: sameEffect(plan.effect, plans.all_sections.effect),
  }
}
