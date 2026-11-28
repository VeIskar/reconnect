// The guided pitch: six steps, two steps of the help tab and an end card, each an absolute
// state of the app plus the line the room reads. Pure: every word with a number in it is built from the scenario file.
import type { IfRebuilt, Scenario, Source } from '../data/contract.ts'
import { demoReducer, type DemoAction, type DemoState } from '../state/demoState.ts'
import { whole } from '../view/format.ts'
import { isSampleData, titleWithoutSampleMark, type SectionView } from '../view/sections.ts'
import type { CompareMode } from './AnswerBar.tsx'
import { helpsAlone, planChoices, planView, type PlanChoice, type PlanView } from '../view/plans.ts'
import type { UseCaseId } from '../help/types.ts'
import { findUseCase } from '../help/useCases.ts'
import { helpView } from '../help/view.ts'

/** Which state of the picked section the map shows: after the flood or rebuilt. */
export type { CompareMode }

/** Where a step puts the app, whatever state the app is in when the step starts. */
export type PitchTarget = Pick<DemoState, 'layerOn' | 'pickedSectionId' | 'evidenceOpen'>

/** With plans in the file: the plan steps; without: the top section, closed then rebuilt. */
export type PitchStepId =
  | 'cold-open'
  | 'damage'
  | 'plan-1'
  | 'plan-2'
  | 'plan-3'
  | 'closed'
  | 'rebuild'
  | 'evidence'
  | 'help-wot'
  | 'help-no-power'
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
  target: PitchTarget
  /** The mode the map takes once the target is reached; null leaves it alone. */
  mode: CompareMode | null
  /** The repair plan the screen shows; null leaves it alone. */
  plan: PlanChoice | null
  /** The use case the help tab shows; null keeps the step off the help tab. */
  help: UseCaseId | null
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
    return `${whole(restored)} estimated residents regain a modelled road, and ${whole(shorter)} more have a modelled drive ${whole(minutes)} min shorter.`
  }
  if (restored > 0) return `${whole(restored)} estimated residents regain a modelled road.`
  if (shorter > 0) {
    return `${whole(shorter)} estimated residents have a modelled drive ${whole(minutes)} min shorter on average.`
  }
  return 'rebuilding this section alone gives no resident a shorter modelled drive.'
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

/** "District hospital, Klodzko" as "the district hospital in Klodzko"; other names as they are. */
function targetWords(name: string): string {
  const [kind, town] = name.split(',').map((part) => part.trim())
  if (!kind || !town) return name
  return `the ${kind[0].toLowerCase()}${kind.slice(1)} in ${town}`
}

/** The opening frame: the scenario's own title and the two numbers of its summary, said as a model. */
export function coldOpen(scenario: Scenario): ColdOpen {
  const { summary } = scenario
  return {
    headline: `${titleWithoutSampleMark(scenario)}.`,
    rows: [
      {
        value: whole(summary.residents_no_road_access),
        text: `estimated residents have no modelled road to ${targetWords(scenario.target.name)}`,
        mark: 'none',
      },
      {
        value: whole(summary.residents_longer_drive),
        text: `estimated residents have a longer modelled drive, ${whole(summary.extra_minutes_mean)} min on average`,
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

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * "2024-09-25T09:59:00" as "25 Sep 2024", short enough for a caption read from the back of
 * the room. Read from the text of the value, like `acquiredDay`, so no time zone moves the day.
 */
function captionDay(acquired: string): string {
  const [year, month, day] = acquired.slice(0, 10).split('-').map(Number)
  const name = SHORT_MONTHS[month - 1]
  if (name === undefined || !Number.isFinite(day) || !Number.isFinite(year)) return acquired.slice(0, 10)
  return `${day} ${name} ${year}`
}

export const SAMPLE_MARK = 'Sample data, written by hand'

function damageCaption(sample: boolean, sections: SectionView[]): string {
  // A fixture was never observed: it must not say Copernicus graded it.
  if (sample) return `The damage layer: ${sectionsWord(sections.length)} destroyed, in a sample written by hand.`
  const source = sections.at(0)?.source
  const seen = source === undefined ? '' : `: ${source.sensor}, ${captionDay(source.acquired)}`
  return `Copernicus EMS graded ${sectionsWord(sections.length)} destroyed${seen}.`
}

function evidenceCaption(sample: boolean, source: Source): string {
  if (sample) {
    const trace = `${source.activation}, ${source.sensor}, ${source.acquired.slice(0, 10)}`
    return `Each section names its Copernicus source: ${trace}. The numbers of this sample are written by hand.`
  }
  return `The damage traces back to Copernicus EMS: ${source.activation}, ${source.sensor}, ${captionDay(source.acquired)}.`
}

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']

/** "410 estimated residents regain a modelled road, and 140 drive 3 min less". */
function effectWords(effect: IfRebuilt): string {
  const parts = [
    effect.residents_access_restored > 0
      ? `${whole(effect.residents_access_restored)} estimated residents regain a modelled road`
      : '',
    effect.residents_shorter_drive > 0
      ? `${whole(effect.residents_shorter_drive)} drive ${whole(effect.minutes_saved_mean)} min less`
      : '',
  ].filter((part) => part !== '')
  return parts.join(', and ') || 'no modelled change'
}

/**
 * One plan in one line. The single repair says how little one section does alone; a larger
 * plan says what it gives, or, once it gives as much as all of them, that it does.
 */
function planCaption(plan: PlanView, sections: SectionView[], totalM: number): string {
  const all = whole(sections.length)
  if (plan.repairs === 1) {
    const idle = sections.filter((view) => !helpsAlone(view.section.if_rebuilt)).length
    if (idle > 0 && idle === sections.length) return `Alone, none of the ${all} repairs changes a modelled drive.`
    const alone = idle > 0 ? `Alone, ${whole(idle)} of ${all} repairs change nothing. ` : ''
    return `${alone}The best one: ${effectWords(plan.effect)}.`
  }
  const count = `${NUMBER_WORDS[plan.repairs] ?? whole(plan.repairs)} repairs`
  if (plan.sameAsAll) return `${count}, ${whole(plan.lengthM)} of ${whole(totalM)} m: the effect of rebuilding all ${all}.`
  return `${count}, ${whole(plan.lengthM)} m: ${effectWords(plan.effect)}.`
}

/** The longest section of the smallest plan that gives anyone their road back. */
function evidenceSectionOf(scenario: Scenario, sections: SectionView[], fallback: PlanView): SectionView | undefined {
  const restoring = (scenario.repair_plans?.plans ?? []).find((plan) => plan.effect.residents_access_restored > 0)
  const ids = restoring?.section_ids ?? fallback.sectionIds
  let longest: SectionView | undefined
  for (const view of sections) {
    if (!ids.includes(view.section.id)) continue
    if (longest === undefined || view.section.length_m > longest.section.length_m) longest = view
  }
  return longest
}

/**
 * The steps of the pitch for one scenario. A file with repair plans tells the plans; a file
 * without them closes and rebuilds its top section. Without a destroyed section there is
 * nothing to rebuild or trace, and those steps are left out rather than faked.
 */
/**
 * The two steps of the help tab, after the evidence: what the cut-off places need for the
 * days of the WOT use case, then which channels still reach them with no power and no mobile
 * network. Every number is the help tab's own calculation on the use case's assumptions, and
 * the caption says so. None when the file has nobody cut off.
 */
function helpSteps(scenario: Scenario): PitchStep[] {
  const on: PitchTarget = { layerOn: true, pickedSectionId: null, evidenceOpen: false }
  const wotCase = findUseCase('wot-two-villages')
  const wot = helpView(scenario, wotCase.state, wotCase.conditions, null, wotCase.id).result
  if (wot.cutOffResidents === 0) return []
  const short = [
    wot.shelter.gap > 0 ? `${whole(wot.shelter.gap)} without a place to stay` : '',
    wot.support.gap > 0 ? `${whole(wot.support.gap)} without assigned support` : '',
  ].filter((part) => part !== '')
  const water =
    wot.water.gap > 0
      ? `${whole(wot.water.need)} L of water needed, ${whole(wot.water.gap)} L short`
      : `${whole(wot.water.need)} L of water needed`
  const days = `${whole(wot.water.days)} ${wot.water.days === 1 ? 'day' : 'days'}`
  const powerCase = findUseCase('no-power')
  const channels = helpView(scenario, powerCase.state, powerCase.conditions, null, powerCase.id).channels
  const fail = channels.filter((channel) => channel.status === 'not-usable').length
  return [
    {
      id: 'help-wot',
      name: 'Help until the road is back',
      kind: 'caption',
      caption: `${whole(wot.residentsInScope)} estimated residents, ${days}: ${[water, ...short].join(', ')}. Calculated from our assumptions.`,
      simulated: true,
      target: on,
      mode: null,
      plan: null,
      help: wotCase.id,
    },
    {
      id: 'help-no-power',
      name: 'No power, no mobile network',
      kind: 'caption',
      caption: `No power, no mobile network: ${fail} of ${channels.length} channels fail; ${channels.length - fail} still reach people, more slowly.`,
      simulated: true,
      target: on,
      mode: null,
      plan: null,
      help: powerCase.id,
    },
  ]
}

export function pitchSteps(scenario: Scenario, sections: SectionView[]): PitchStep[] {
  const sample = isSampleData(scenario)
  const top = sections.at(0)
  const off: PitchTarget = { layerOn: false, pickedSectionId: null, evidenceOpen: false }
  const on: PitchTarget = { layerOn: true, pickedSectionId: null, evidenceOpen: false }
  const onTop: PitchTarget = { ...on, pickedSectionId: top?.section.id ?? null }
  const [noRoad] = coldOpen(scenario).rows

  const steps: PitchStep[] = [
    {
      id: 'cold-open',
      name: 'Cold open',
      kind: 'frame',
      caption: `${noRoad.value} ${noRoad.text}.`,
      simulated: false,
      target: off,
      mode: null,
      plan: null,
      help: null,
    },
    {
      id: 'damage',
      name: 'The damage',
      kind: 'caption',
      caption: damageCaption(sample, sections),
      simulated: false,
      target: on,
      mode: null,
      plan: null,
      help: null,
    },
  ]

  const plans = planChoices(scenario)
    .filter((choice): choice is number => choice !== 'all' && choice <= 3)
    .flatMap((choice) => planView(scenario, choice) ?? [])
  if (plans.length > 0) {
    // The real story: one repair alone does little, two give everyone their road back, three
    // give as much as all of them. The plan tells it; the order of 38 would not.
    const totalM = scenario.repair_plans?.all_sections.length_m ?? 0
    let shown = plans[0]
    for (const plan of plans) {
      shown = plan
      steps.push({
        id: `plan-${plan.repairs}` as PitchStepId,
        name: plan.repairs === 1 ? '1 repair' : `${plan.repairs} repairs`,
        kind: 'caption',
        caption: planCaption(plan, sections, totalM),
        simulated: true,
        target: on,
        // Two repairs are where the road comes back: the room sees before and after side by side.
        mode: plan.repairs === 2 ? 'compare' : 'rebuilt',
        plan: plan.choice,
        help: null,
      })
      if (plan.sameAsAll) break
    }
    const evidence = evidenceSectionOf(scenario, sections, shown) ?? top
    if (evidence !== undefined) {
      steps.push({
        id: 'evidence',
        name: 'The evidence',
        kind: 'caption',
        caption: evidenceCaption(sample, evidence.source),
        simulated: false,
        target: { layerOn: true, pickedSectionId: evidence.section.id, evidenceOpen: true },
        // The evidence is about the observed damage: the network after the flood, not rebuilt.
        mode: 'after',
        plan: null,
        help: null,
      })
    }
    steps.push(...helpSteps(scenario))
    steps.push({
      id: 'end',
      name: 'End card',
      kind: 'frame',
      caption: `ReConnect. ${END_CARD.headline}`,
      simulated: false,
      target: on,
      mode: 'rebuilt',
      plan: shown.choice,
      help: null,
    })
    return steps
  }

  if (top !== undefined) {
    steps.push(
      {
        id: 'closed',
        name: 'After the flood',
        kind: 'caption',
        caption: `Section ${top.section.rank} is closed: ${top.places.map((place) => place.name).join(' and ') || 'the places behind it'} lose their shortest road.`,
        simulated: false,
        target: onTop,
        mode: 'after',
        plan: null,
        help: null,
      },
      {
        id: 'rebuild',
        name: 'The rebuild',
        kind: 'caption',
        caption: rebuildCaption(top),
        simulated: true,
        target: onTop,
        mode: 'rebuilt',
        plan: null,
        help: null,
      },
      {
        id: 'evidence',
        name: 'The evidence',
        kind: 'caption',
        caption: evidenceCaption(sample, top.source),
        simulated: false,
        target: { ...onTop, evidenceOpen: true },
        mode: 'after',
        plan: null,
        help: null,
      },
    )
  }

  steps.push(...helpSteps(scenario))
  steps.push({
    id: 'end',
    name: 'End card',
    kind: 'frame',
    caption: `ReConnect. ${END_CARD.headline}`,
    simulated: false,
    target: onTop,
    mode: top === undefined ? null : 'rebuilt',
    plan: null,
    help: null,
  })
  return steps
}
