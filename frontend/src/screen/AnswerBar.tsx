import { useRef, type ReactNode } from 'react'
import type { Scenario } from '../data/contract.ts'
import type { DemoState } from '../state/demoState.ts'
import { whole } from '../view/format.ts'
import type { RepairPlan } from '../data/contract.ts'
import {
  helpsAlone,
  noSectionAloneReconnects,
  smallestPlanWith,
  togetherNote,
  type PlanChoice,
  type PlanView,
} from '../view/plans.ts'
import type { SectionView } from '../view/sections.ts'
import { useCountUp } from './useCountUp.ts'

/** The network after the flood, or the same with the picked section rebuilt (simulated). */
export type CompareMode = 'after' | 'compare' | 'rebuilt'

type AnswerBarProps = {
  scenario: Scenario
  /** In `rank` order. */
  sections: SectionView[]
  demo: DemoState
  picked: SectionView | undefined
  mode: CompareMode
  onToggleLayer: () => void
  onPick: (sectionId: string) => void
  onModeChange: (mode: CompareMode) => void
  onShowEvidence: () => void
  /** The repair plan on screen when nothing is picked; null without plans in the file. */
  plan: PlanView | null
  planChoices: PlanChoice[]
  onPlanChange: (choice: PlanChoice) => void
  /** Which tab the band speaks for. */
  view: ScreenTab
  /** Opens the repair-plan tab; absent when the file has no plans. */
  onSeePlan?: () => void
}

export type ScreenTab = 'damage' | 'plan' | 'sources'

function planLabel(choice: PlanChoice, allCount: number): string {
  if (choice === 'all') return `all ${allCount}`
  return choice === 1 ? '1 repair' : `${choice} repairs`
}

const SPELLED = ['', 'One', 'Two', 'Three', 'Four', 'Five']

/**
 * The plan's headline: what it gives, first. A plan as good as rebuilding everything says its
 * size ("Three repairs, 449 of 4,818 m (9%): the effect of rebuilding all 38"); else the
 * residents who regain a modelled road, else the shorter drive, else only its size. Every
 * number is the file's; the share of metres is rounded to a whole percent.
 */
function planTitle(plan: PlanView, totalM: number, allCount: number): string {
  if (plan.choice === 'all') return `All ${allCount} sections, ${whole(totalM)} m`
  const count = `${SPELLED[plan.repairs] ?? String(plan.repairs)} ${plan.repairs === 1 ? 'repair' : 'repairs'}`
  const size = `${count}, ${whole(plan.lengthM)} of ${whole(totalM)} m`
  const { residents_access_restored: restored, residents_shorter_drive: shorter } = plan.effect
  if (plan.sameAsAll) {
    const share = totalM > 0 ? ` (${Math.round((plan.lengthM / totalM) * 100)}%)` : ''
    return `${size}${share}: the effect of rebuilding all ${allCount}`
  }
  if (restored > 0) return `${count}: ${whole(restored)} estimated residents regain a modelled road`
  if (shorter > 0) {
    return `${count}: ${whole(shorter)} estimated residents drive ${whole(plan.effect.minutes_saved_mean)} min less`
  }
  return size
}

const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

function countWord(count: number): string {
  return COUNT_WORDS[count] ?? whole(count)
}

/**
 * Said of a section that changes nothing alone but is part of a plan that does: "On its own it
 * changes nobody's drive; rebuilt with the other repair of the two-repair plan, 410 estimated
 * residents regain a modelled road." Every number is the plan's, from the file.
 */
function togetherLine(plan: RepairPlan): string {
  const others = plan.repairs - 1
  const company = others === 1 ? 'the other repair' : `the other ${countWord(others)} repairs`
  const { residents_access_restored: restored, residents_shorter_drive: shorter } = plan.effect
  const gains = [
    restored > 0 ? `${whole(restored)} estimated residents regain a modelled road` : '',
    shorter > 0
      ? `${whole(shorter)}${restored > 0 ? '' : ' estimated residents'} have a modelled drive ${whole(plan.effect.minutes_saved_mean)} min shorter`
      : '',
  ].filter((part) => part !== '')
  return `On its own it changes nobody's drive; rebuilt with ${company} of the ${countWord(plan.repairs)}-repair plan, ${gains.join(' and ')}.`
}

/** "Stronie Slaskie" from "Stronie Slaskie, junction of the roads to …". */
function destination(name: string): string {
  const comma = name.indexOf(',')
  return comma < 0 ? name : name.slice(0, comma)
}

/** One number of the file, counted up when it arrives. */
function Num({ value, unit, testId, play }: { value: number; unit?: string; testId: string; play: boolean }) {
  const digits = useRef<HTMLSpanElement>(null)
  useCountUp(digits, value, play)
  return (
    <strong className="answer__num" data-testid={testId}>
      <span ref={digits}>{whole(value)}</span>
      {unit !== undefined && ` ${unit}`}
    </strong>
  )
}

/** A clause of the gain sentence; a zero clause is not said, but its number stays readable. */
function Clause({ show, children }: { show: boolean; children: ReactNode }) {
  return <span className={show ? undefined : 'sr-only'}>{children}</span>
}

/** The layer switch: in the band before the layer is on, at the top of the panel after. */
export function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="layer-switch">
      <span className="layer-switch__label">Copernicus damage layer</span>
      <span className="layer-switch__state" aria-hidden="true">
        {on ? 'On' : 'Off'}
      </span>
      <span className="layer-switch__track" aria-hidden="true">
        <span className="layer-switch__thumb" />
      </span>
    </button>
  )
}

function Bar({ children, tone, plan = false }: { children: ReactNode; tone: 'question' | 'answer' | 'simulated'; plan?: boolean }) {
  return (
    <section aria-labelledby="answer-heading" className="answer" data-tone={tone} data-plan={plan || undefined} data-map-cover="top">
      {children}
    </section>
  )
}

/**
 * The one sentence the screen is about, across the top of the map. Before the layer it asks
 * the question; with the layer on it gives the answer, the top of the ranking; with a section
 * picked it says what rebuilding it gives, in the three numbers of its `if_rebuilt`, and that
 * this is a simulation. Every number is the file's; nothing is added up here.
 */
export function AnswerBar(props: AnswerBarProps) {
  const { scenario, sections, demo, picked, mode, onToggleLayer, onPick, onModeChange, onShowEvidence } =
    props
  const { plan, planChoices, onPlanChange, view, onSeePlan } = props
  const top = sections[0]

  if (!demo.layerOn) {
    return (
      <Bar tone="question">
        <h2 id="answer-heading" className="answer__title">
          After the flood, which road do you rebuild first?
        </h2>
        <div className="answer__actions">
          <Switch on={false} onToggle={onToggleLayer} />
        </div>
      </Bar>
    )
  }

  if (view === 'sources') {
    return (
      <Bar tone="answer">
        <div className="answer__text">
          <h2 id="answer-heading" className="answer__title">
            Where every number comes from
          </h2>
          <p className="answer__line">
            Copernicus EMS damage grading, OpenStreetMap roads and the GHSL population grid,
            combined into one file before the demo.
          </p>
        </div>
      </Bar>
    )
  }

  if (view === 'plan' && plan !== null && scenario.repair_plans !== undefined) {
    const shown = mode === 'after' ? 'after' : 'rebuilt'
    const effect = plan.effect
    const totalM = scenario.repair_plans.all_sections.length_m
    const together = togetherNote(scenario, plan)
    return (
      <Bar tone={shown === 'rebuilt' ? 'simulated' : 'answer'} plan>
        <div className="answer__text">
          <h2 id="answer-heading" className="answer__title">
            {planTitle(plan, totalM, sections.length)}
          </h2>
          <p className="answer__line" aria-live="polite">
            {shown === 'after' && <span className="answer__if">If rebuilt: </span>}
            {effect.residents_access_restored > 0 && (
              <>
                <strong className="answer__num">{whole(effect.residents_access_restored)}</strong>{' '}
                estimated residents regain a modelled road to the hospital
              </>
            )}
            {effect.residents_access_restored > 0 && effect.residents_shorter_drive > 0 && ' · '}
            {effect.residents_shorter_drive > 0 && (
              <>
                <strong className="answer__num">{whole(effect.residents_shorter_drive)}</strong>{' '}
                estimated residents: modelled drive{' '}
                <strong className="answer__num">{whole(effect.minutes_saved_mean)} min</strong> shorter
              </>
            )}
            {effect.residents_access_restored === 0 && effect.residents_shorter_drive === 0 &&
              'No modelled change in road access to the hospital.'}
          </p>
          <p className="answer__note">
            {plan.choice !== 'all' && (
              <strong className="answer__same">
                {whole(plan.lengthM)} m of the {whole(totalM)} m destroyed
                {plan.sameAsAll && ` · the same hospital access as rebuilding all ${sections.length}`}.{' '}
              </strong>
            )}
            {together !== null && <strong className="answer__same">{together} </strong>}
            Each option is the best set for that number of repairs in the model, not a work order.
          </p>
        </div>
        <div className="answer__actions answer__actions--stack">
          <div role="group" aria-label="With how many repairs" className="plans">
            {planChoices.map((choice) => (
              <button
                key={String(choice)}
                type="button"
                aria-pressed={choice === plan.choice}
                onClick={() => onPlanChange(choice)}
                className="plans__option"
              >
                {planLabel(choice, sections.length)}
              </button>
            ))}
          </div>
        </div>
      </Bar>
    )
  }

  // The damage tab with plans in the file: the band states the damage and points to the plan.
  if (picked === undefined && onSeePlan !== undefined) {
    return (
      <Bar tone="answer">
        <div className="answer__text">
          <h2 id="answer-heading" className="answer__title">
            {sections.length === 1 ? '1 road section destroyed' : `${whole(sections.length)} road sections destroyed`}
          </h2>
          {noSectionAloneReconnects(scenario) ? (
            <p className="answer__line">
              No section alone gives any of the{' '}
              <strong className="answer__num">{whole(scenario.summary.residents_no_road_access)}</strong>{' '}
              estimated cut-off residents a modelled road back.
            </p>
          ) : (
            <p className="answer__line">
              <strong className="answer__num">{whole(scenario.summary.residents_no_road_access)}</strong>{' '}
              estimated residents have no modelled road to {scenario.target.name}. Which few
              repairs give them a modelled road back?
            </p>
          )}
        </div>
        <div className="answer__actions">
          <button type="button" className="primary-button" onClick={onSeePlan}>
            See the repair plan
          </button>
        </div>
      </Bar>
    )
  }

  if (picked === undefined) {
    const gain = top?.section.if_rebuilt
    return (
      <Bar tone="answer">
        <div className="answer__text">
          <h2 id="answer-heading" className="answer__title">
            {top === undefined ? 'No destroyed road section in this scenario' : `Rebuild ${destination(top.section.name)} first`}
          </h2>
          {gain !== undefined && (
            <p className="answer__line">
              {gain.residents_access_restored > 0
                ? `${whole(gain.residents_access_restored)} estimated residents regain a modelled road to ${scenario.target.name}.`
                : `${whole(gain.residents_shorter_drive)} estimated residents: modelled drive ${whole(gain.minutes_saved_mean)} min shorter to ${scenario.target.name}.`}
            </p>
          )}
        </div>
        <div className="answer__actions">
          {top !== undefined && (
            <button type="button" className="primary-button" onClick={() => onPick(top.section.id)}>
              Simulate the rebuild
            </button>
          )}
        </div>
      </Bar>
    )
  }

  const { section } = picked
  const gain = section.if_rebuilt
  const rebuilt = mode === 'rebuilt'
  // The list and the map number only the sections that help alone; the others are "this section".
  const which = helpsAlone(gain) ? `section ${section.rank}` : 'this section'
  // A section that changes nothing alone says what the smallest plan holding it gives instead.
  const inPlan = helpsAlone(gain) ? undefined : smallestPlanWith(scenario, section.id)
  return (
    <Bar tone={rebuilt ? 'simulated' : 'answer'}>
      <div className="answer__text">
        <h2 id="answer-heading" className="answer__title">
          {rebuilt ? `If ${which} is rebuilt` : `After the flood, ${which} is closed`}{' '}
          <span className="answer__place">{destination(section.name)}</span>
        </h2>
        <p className="answer__line" aria-live="polite">
          {!rebuilt && helpsAlone(gain) && <span className="answer__if">If rebuilt: </span>}
          <Clause show={gain.residents_access_restored > 0}>
            <Num value={gain.residents_access_restored} testId="rebuilt-residents-access-restored" play={rebuilt} />{' '}
            estimated residents regain a modelled road to the hospital
          </Clause>
          {gain.residents_access_restored > 0 && gain.residents_shorter_drive > 0 && ' · '}
          <Clause show={gain.residents_shorter_drive > 0}>
            <Num value={gain.residents_shorter_drive} testId="rebuilt-residents-shorter-drive" play={rebuilt} />{' '}
            estimated residents: modelled drive{' '}
            <Num value={gain.minutes_saved_mean} unit="min" testId="rebuilt-minutes-saved" play={rebuilt} /> shorter
          </Clause>
          {!helpsAlone(gain) &&
            (inPlan === undefined ? (
              <span>On its own, rebuilding this section changes nobody's drive to the hospital.</span>
            ) : (
              <span>{togetherLine(inPlan)}</span>
            ))}
        </p>
        <p className="answer__note">
          Simulated: modelled from the road network and a population grid, every other destroyed
          section stays closed.
        </p>
      </div>
      <div className="answer__actions">
        <div role="group" aria-label="Show the road network" className="compare">
          <button type="button" aria-pressed={!rebuilt} onClick={() => onModeChange('after')} className="compare__option">
            After the flood
          </button>
          <button type="button" aria-pressed={rebuilt} onClick={() => onModeChange('rebuilt')} className="compare__option">
            Rebuilt
          </button>
        </div>
        <button type="button" onClick={onShowEvidence} className="primary-button">
          Show evidence
        </button>
      </div>
    </Bar>
  )
}
