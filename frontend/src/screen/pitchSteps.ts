// The guided pitch: eight steps, each an absolute state of the app plus the line the room
// reads. Pure: every word with a number in it is built from the scenario file.
import type { Scenario } from '../data/contract.ts'
import { demoReducer, type DemoAction, type DemoState } from '../state/demoState.ts'
import { acquiredDay, whole } from '../view/format.ts'
import { isSampleData, titleWithoutSampleMark, type SectionView } from '../view/sections.ts'
import type { CompareMode } from './AnswerBar.tsx'
import { planChoices, planView, type PlanChoice } from '../view/plans.ts'

/** Which state of the picked section the map shows: after the flood or rebuilt. */
export type { CompareMode }

/** Where a step puts the app, whatever state the app is in when the step starts. */
export type PitchTarget = Pick<DemoState, 'layerOn' | 'pickedSectionId' | 'evidenceOpen'>

export type PitchStepId =
  | 'cold-open'
  | 'valley'
  | 'damage'
  | 'ranking'
  | 'plan-1'
  | 'plan-2'
  | 'plan-3'
  | 'plan-4'
  | 'plan-5'
  | 'compare'
  | 'planner'
  | 'rebuild'
  | 'closed'
  | 'evidence'
  | 'end'

export type PitchStep = {
  id: PitchStepId
  /** Short name, for the accessible name of a frame. */
  name: string
  /** A frame covers the app; a caption runs along the bottom of the map. */
  kind: 'frame' | 'caption'
  /** What the band says, or for a frame what a screen reader announces. */
  caption: string
  /** The caption speaks about a modelled result, never an observed one. */
  simulated: boolean
  /** The caption points at the board on the right. */
  pointsAtBoard: boolean
  target: PitchTarget
  /** The mode the map takes once the target is reached; null leaves it alone. */
  mode: CompareMode | null
  /** The repair plan the screen shows; null leaves it alone. */
  plan: PlanChoice | null
}

/** The state a target really means: no layer, no pick; no pick, no evidence. */
export function normalTarget(target: PitchTarget): PitchTarget {
  const pickedSectionId = target.layerOn ? target.pickedSectionId : null
  return {
    layerOn: target.layerOn,
    pickedSectionId,
    evidenceOpen: pickedSectionId !== null && target.evidenceOpen,
  }
}

export function reached(current: DemoState, target: PitchTarget): boolean {
  const goal = normalTarget(target)
  return (
    current.layerOn === goal.layerOn &&
    current.pickedSectionId === goal.pickedSectionId &&
    current.evidenceOpen === goal.evidenceOpen
  )
}

/**
 * The actions that take the app from `current` to `target`. The layer and the pick toggle,
 * so the list is worked out by running each action through the app's own reducer: switching
 * the layer off lets go of the pick and the evidence, picking the picked section unpicks it,
 * and the evidence opens only on a picked section.
 */
export function actionsToReach(current: DemoState, target: PitchTarget): DemoAction[] {
  const goal = normalTarget(target)
  const actions: DemoAction[] = []
  let state = current
  const apply = (action: DemoAction) => {
    actions.push(action)
    state = demoReducer(state, action)
  }

  if (state.layerOn !== goal.layerOn) apply({ type: 'layerToggled' })
  if (state.pickedSectionId !== goal.pickedSectionId) {
    const sectionId = goal.pickedSectionId ?? state.pickedSectionId
    if (sectionId !== null) apply({ type: 'sectionPicked', sectionId })
  }
  if (state.evidenceOpen !== goal.evidenceOpen) {
    apply({ type: goal.evidenceOpen ? 'evidenceOpened' : 'evidenceClosed' })
  }
  return actions
}

/** The sentence of RebuildEffect's insight, as plain text for the caption. */
export function gainSentence(view: SectionView): string {
  const gain = view.section.if_rebuilt
  const restored = gain.residents_access_restored
  const shorter = gain.residents_shorter_drive
  const minutes = gain.minutes_saved_mean
  if (restored > 0 && shorter > 0) {
    return `${whole(restored)} estimated residents get their road to the hospital back, and ${whole(shorter)} more reach it ${whole(minutes)} min sooner.`
  }
  if (restored > 0) return `${whole(restored)} estimated residents get their road to the hospital back.`
  if (shorter > 0) {
    return `${whole(shorter)} estimated residents reach the hospital ${whole(minutes)} min sooner on average.`
  }
  return 'rebuilding this section alone gives no resident a shorter drive.'
}

/** The first part of a section name, before its comma: "Stronie Slaskie". */
function shortName(name: string): string {
  return name.split(',')[0].trim()
}

function rebuildCaption(view: SectionView): string {
  const gain = view.section.if_rebuilt
  const anyGain = gain.residents_access_restored > 0 || gain.residents_shorter_drive > 0
  const name = shortName(view.section.name)
  return anyGain ? `Rebuild ${name} first: ${gainSentence(view)}` : `${name}: ${gainSentence(view)}`
}

function sectionsWord(count: number): string {
  return count === 1 ? '1 road section' : `${whole(count)} road sections`
}

export type ColdOpen = {
  headline: string
  rows: { value: string; text: string; mark: 'none' | 'longer' }[]
  question: string
}

/** The opening frame: the scenario's own title and the two numbers of its summary, said as a model. */
export function coldOpen(scenario: Scenario): ColdOpen {
  const { summary } = scenario
  return {
    headline: `${titleWithoutSampleMark(scenario)}.`,
    rows: [
      {
        value: whole(summary.residents_no_road_access),
        text: 'estimated residents with no road to the district hospital in the model',
        mark: 'none',
      },
      {
        value: whole(summary.residents_longer_drive),
        text: `estimated residents drive longer, ${whole(summary.extra_minutes_mean)} min on average`,
        mark: 'longer',
      },
    ],
    question: 'Which road do you rebuild first?',
  }
}

/** The closing frame. Who pays is a hypothesis and says so; no price and no customer. */
export const END_CARD = {
  headline: 'Which road first, and what it gives, in one screen.',
  blocks: [
    { title: 'For', lines: ['The duty officer of a county crisis management centre'] },
    { title: 'Paid by, our hypothesis', lines: ["The voivode's crisis department"] },
    { title: 'First pilot', lines: ["Re-rank the county's own 2024 repair list with them"] },
    {
      title: 'Built on EU space data',
      lines: ['Copernicus EMS, GHSL from JRC', 'and OpenStreetMap roads'],
    },
  ],
} as const

/** "Copernicus EMS, EMSR756, GeoEye-1, 25 September 2024": what one section traces to. */
function traceOf(source: SectionView['source']): string {
  return `Copernicus EMS, ${source.activation}, ${source.sensor}, ${acquiredDay(source.acquired)}`
}

export const SAMPLE_MARK = 'Sample data, written by hand'

/**
 * The steps of the pitch for one scenario. Without a destroyed section there is nothing to
 * rebuild, compare or trace, and those three steps are left out rather than faked.
 */
export function pitchSteps(scenario: Scenario, sections: SectionView[]): PitchStep[] {
  const sample = isSampleData(scenario)
  const top = sections.at(0)
  const off: PitchTarget = { layerOn: false, pickedSectionId: null, evidenceOpen: false }
  const on: PitchTarget = { layerOn: true, pickedSectionId: null, evidenceOpen: false }
  const onTop: PitchTarget = { ...on, pickedSectionId: top?.section.id ?? null }
  const opening = coldOpen(scenario)

  const steps: PitchStep[] = [
    {
      id: 'cold-open',
      name: 'Cold open',
      kind: 'frame',
      caption: [opening.headline, ...opening.rows.map((row) => `${row.value} ${row.text}.`), opening.question].join(' '),
      simulated: false,
      pointsAtBoard: false,
      target: off,
      mode: null,
      plan: null,
    },
    {
      id: 'valley',
      name: 'The valley',
      kind: 'caption',
      caption: `The roads to ${scenario.target.name}, before the flood.`,
      simulated: false,
      pointsAtBoard: false,
      target: off,
      mode: null,
      plan: null,
    },
    {
      id: 'damage',
      name: 'The damage',
      kind: 'caption',
      // A fixture was never observed: it must not say Copernicus mapped it.
      caption: sample
        ? `The damage layer: ${sectionsWord(sections.length)} destroyed, in a sample written by hand.`
        : `Copernicus EMS mapped the damage: ${sectionsWord(sections.length)} destroyed.`,
      simulated: false,
      pointsAtBoard: false,
      target: on,
      mode: null,
      plan: null,
    },
    {
      id: 'ranking',
      name: 'The ranking',
      kind: 'caption',
      caption: 'ReConnect ranks every destroyed section by residents and minutes regained.',
      simulated: false,
      pointsAtBoard: true,
      target: on,
      mode: null,
      plan: null,
    },
  ]

  const choices = planChoices(scenario).filter((choice): choice is number => choice !== 'all')
  if (choices.length > 0) {
    // The real story: the order of 38 says little alone; the plans say which few repairs
    // give everyone their road back. The ranking step makes way for them.
    steps.pop()
    const total = scenario.repair_plans?.all_sections.length_m ?? 0
    let lastFull: number | null = null
    for (const choice of choices.slice(0, 5)) {
      const plan = planView(scenario, choice)
      if (plan === null) continue
      const effect = plan.effect
      const parts = [
        effect.residents_access_restored > 0
          ? `${whole(effect.residents_access_restored)} estimated residents get their road to the hospital back`
          : '',
        effect.residents_shorter_drive > 0
          ? `${whole(effect.residents_shorter_drive)} drive ${whole(effect.minutes_saved_mean)} min shorter`
          : '',
      ].filter((part) => part !== '')
      const size = `${choice === 1 ? '1 repair' : `${choice} repairs`}, ${whole(plan.lengthM)} of ${whole(total)} m`
      const same = plan.sameAsAll ? ` The same hospital access as rebuilding all ${whole(sections.length)}.` : ''
      steps.push({
        id: `plan-${choice}` as PitchStepId,
        name: size,
        kind: 'caption',
        caption: `${size}: ${parts.join(', ') || 'no modelled change'}.${same}`,
        simulated: true,
        pointsAtBoard: false,
        target: on,
        mode: 'rebuilt',
        plan: choice,
      })
      if (plan.sameAsAll && lastFull === null) {
        lastFull = choice
        break
      }
    }
    const full = lastFull ?? choices[choices.length - 1]
    steps.push({
      id: 'compare',
      name: 'Compare',
      kind: 'caption',
      caption: 'Drag the line: after the flood on the left, the same valley with these repairs on the right (simulated).',
      simulated: true,
      pointsAtBoard: false,
      target: on,
      mode: 'compare',
      plan: full,
    })
    const fullPlan = planView(scenario, full)
    const evidenceSection = sections.find((view) => fullPlan?.sectionIds.includes(view.section.id)) ?? top
    if (evidenceSection !== undefined) {
      const { source } = evidenceSection
      steps.push({
        id: 'evidence',
        name: 'The evidence',
        kind: 'caption',
        caption: `Each section traces to ${traceOf(source)}.`,
        simulated: false,
        pointsAtBoard: false,
        target: { layerOn: true, pickedSectionId: evidenceSection.section.id, evidenceOpen: true },
        mode: 'rebuilt',
        plan: null,
      })
    }
    steps.push({
      id: 'planner',
      name: 'Next',
      kind: 'caption',
      caption: 'Next: the Civil Support Planner, an illustrative planning scenario for shelter and water.',
      simulated: false,
      pointsAtBoard: false,
      target: on,
      mode: 'rebuilt',
      plan: full,
    })
    steps.push({
      id: 'end',
      name: 'End card',
      kind: 'frame',
      caption: `ReConnect. ${END_CARD.headline}`,
      simulated: false,
      pointsAtBoard: false,
      target: on,
      mode: 'rebuilt',
      plan: full,
    })
    return steps
  }

  if (top !== undefined) {
    const { source } = top
    const trace = `${source.activation}, ${source.sensor}, ${source.acquired.slice(0, 10)}`
    steps.push(
      {
        id: 'closed',
        name: 'After the flood',
        kind: 'caption',
        caption: `Section ${top.section.rank} is closed: ${top.places.map((place) => place.name).join(' and ') || 'the places behind it'} lose their shortest road.`,
        simulated: false,
        pointsAtBoard: false,
        target: onTop,
        mode: 'after',
        plan: null,
      },
      {
        id: 'rebuild',
        name: 'The rebuild',
        kind: 'caption',
        caption: rebuildCaption(top),
        simulated: true,
        pointsAtBoard: false,
        target: onTop,
        mode: 'rebuilt',
        plan: null,
      },
      {
        id: 'evidence',
        name: 'The evidence',
        kind: 'caption',
        caption: sample
          ? `Each section names its Copernicus source: ${trace}. The numbers of this sample are written by hand.`
          : `Each section traces to ${traceOf(source)}.`,
        simulated: false,
        pointsAtBoard: false,
        target: { ...onTop, evidenceOpen: true },
        mode: 'rebuilt',
        plan: null,
      },
    )
  }

  steps.push({
    id: 'end',
    name: 'End card',
    kind: 'frame',
    caption: `ReConnect. ${END_CARD.headline}`,
    simulated: false,
    pointsAtBoard: false,
    target: onTop,
    mode: top === undefined ? null : 'rebuilt',
    plan: null,
  })
  return steps
}
