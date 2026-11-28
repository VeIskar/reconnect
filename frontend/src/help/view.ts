// What the help tab renders, from the scenario and the user's assumptions. Every number comes
// from compute and rankChannels; nothing here adds a formula.

import type { Scenario } from '../data/contract.ts'
import { isSampleData } from '../view/sections.ts'
import { areaFacts } from './areaFacts.ts'
import { rankChannels } from './channels.ts'
import { compute, delta } from './model.ts'
import type { Conditions, HelpLead, HelpResult, HelpState, HelpView, PlaceNeed, UseCaseId } from './types.ts'
import { findUseCase } from './useCases.ts'

function needsOf(scenario: Scenario, result: HelpResult): PlaceNeed[] {
  const byId = new Map(scenario.places.map((p) => [p.id, p]))
  return result.placeIds.flatMap((id) => {
    const place = byId.get(id)
    if (place === undefined) return []
    // The same compute on a scope of this one place: no new formula. With less than 100 %
    // affected the places may not add up exactly to the card (rounding per place).
    const one = compute({ ...result.state, scope: 'custom', customPlaceIds: [id] }, scenario.places)
    return [
      {
        placeId: place.id,
        name: place.name,
        residents: place.residents,
        access: place.access,
        lon: place.lon,
        lat: place.lat,
        waterLitresPerDay: one.water.dailyNeed,
      },
    ]
  })
}

/** The places in scope, each with its residents and the water it needs per day. */
export function placeNeeds(scenario: Scenario, state: HelpState): PlaceNeed[] {
  return needsOf(scenario, compute(state, scenario.places))
}

export function helpView(
  scenario: Scenario,
  state: HelpState,
  conditions: Conditions,
  previous: HelpResult | null,
  useCaseId: UseCaseId | null,
): HelpView {
  const result = compute(state, scenario.places)
  return {
    useCase: useCaseId,
    result,
    delta: delta(previous, result),
    // The context the static planner passes (public/planner/src/app.js).
    channels: rankChannels(conditions, {
      placesInScope: result.placesInScope,
      cutOffPlaces: result.cutOffPlaces,
      supportNeed: result.support.need,
      hasSite: result.shelter.available > 0 || result.state.waterDeliveryLitresPerDay > 0,
    }),
    places: needsOf(scenario, result),
    area: areaFacts(scenario),
    sample: isSampleData(scenario),
  }
}

/**
 * The help tab's session: the use case, which block leads the panel, the assumptions, the
 * conditions, the result before the last change.
 */
export type HelpSession = {
  useCaseId: UseCaseId | null
  /** Set only by choosing a use case: a toggle or a slider never moves the blocks under the hand. */
  lead: HelpLead
  state: HelpState
  conditions: Conditions
  previous: HelpResult | null
}

/**
 * A use case chosen: a new question, so no "since your last change" line. With no power and no
 * mobile network the question is how to reach people, so that block leads.
 */
export function sessionFor(id: UseCaseId): HelpSession {
  const chosen = findUseCase(id)
  return {
    useCaseId: id,
    lead: id === 'no-power' ? 'reach' : 'needs',
    state: chosen.state,
    conditions: chosen.conditions,
    previous: null,
  }
}

/** A slider moved: no longer a use case; the result before is kept for the change lines. */
export function withAssumptions(now: HelpSession, patch: Partial<HelpState>, before: HelpResult): HelpSession {
  return { ...now, useCaseId: null, state: { ...now.state, ...patch }, previous: before }
}

/**
 * A conditions toggle: no longer a use case, and no "since your last change" line, because the
 * conditions change no card; the line of the earlier slider move would be out of date.
 */
export function withConditions(now: HelpSession, patch: Partial<Conditions>): HelpSession {
  return { ...now, useCaseId: null, conditions: { ...now.conditions, ...patch }, previous: null }
}
