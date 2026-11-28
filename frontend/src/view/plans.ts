import type { IfRebuilt, RepairPlan, Scenario } from '../data/contract.ts'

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

/** Whether rebuilding one section by itself changes anybody's drive to the hospital. */
export function helpsAlone(effect: IfRebuilt): boolean {
  return effect.residents_access_restored > 0 || effect.residents_shorter_drive > 0
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

function word(count: number): string {
  return WORDS[count] ?? String(count)
}

/**
 * Said when a plan works only because its sections are rebuilt together: "Neither section
 * helps alone." or "Two of the three sections help only together." Null when that is not so.
 */
export function togetherNote(scenario: Scenario, plan: PlanView): string | null {
  if (plan.choice === 'all') return null
  const inPlan = scenario.sections.filter((section) => plan.sectionIds.includes(section.id))
  const idle = inPlan.filter((section) => !helpsAlone(section.if_rebuilt)).length
  if (idle < 2) return null
  if (idle === inPlan.length) {
    return idle === 2 ? 'Neither section helps alone.' : `None of the ${word(idle)} sections helps alone.`
  }
  const lead = word(idle)
  return `${lead[0].toUpperCase()}${lead.slice(1)} of the ${word(inPlan.length)} sections help only together.`
}

/**
 * The smallest plan of the file that holds this section and changes anybody's drive: what the
 * section gives together with the other repairs of that plan. Undefined when there is none.
 */
export function smallestPlanWith(scenario: Scenario, sectionId: string): RepairPlan | undefined {
  return (scenario.repair_plans?.plans ?? [])
    .filter((plan) => plan.section_ids.includes(sectionId) && helpsAlone(plan.effect))
    .reduce<RepairPlan | undefined>((best, plan) => (best === undefined || plan.repairs < best.repairs ? plan : best), undefined)
}

/** True when the flood cut people off and no single section gives any of them a road back. */
export function noSectionAloneReconnects(scenario: Scenario): boolean {
  return (
    scenario.summary.residents_no_road_access > 0 &&
    scenario.sections.every((section) => section.if_rebuilt.residents_access_restored === 0)
  )
}
