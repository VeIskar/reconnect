// The three use cases of the help tab: the planner's presets plus conditions. Their numbers come
// from compute, never typed in.

import { DEFAULT_CONDITIONS } from './channels.ts'
import { presetState } from './model.ts'
import type { UseCase, UseCaseId } from './types.ts'

export const USE_CASES: UseCase[] = [
  {
    id: 'wot-two-villages',
    label: 'WOT: 2 cut-off villages, 7 days',
    sentence: 'What two villages with no modelled road need for a week, before the road is back.',
    state: presetState('cut-off-villages'),
    conditions: { ...DEFAULT_CONDITIONS },
  },
  {
    id: 'no-power',
    label: 'No power, no mobile network',
    sentence: 'Which channels still reach people when phones and power are down.',
    state: presetState('cut-off-villages'),
    conditions: { ...DEFAULT_CONDITIONS, power: 'out', mobile: 'down' },
  },
  {
    id: 'valley-wide',
    label: 'Valley-wide flood',
    sentence: 'Where people could stay if the whole valley is hit: what exists, capacity unknown.',
    state: presetState('valley-wide'),
    conditions: { ...DEFAULT_CONDITIONS },
  },
]

export function findUseCase(id: UseCaseId): UseCase {
  const found = USE_CASES.find((u) => u.id === id)
  if (found === undefined) throw new Error(`unknown use case ${id}`)
  return found
}
