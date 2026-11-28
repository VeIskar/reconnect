import { useRef, type ReactNode } from 'react'
import type { Scenario } from '../data/contract.ts'
import type { DemoState } from '../state/demoState.ts'
import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import { useCountUp } from './useCountUp.ts'

/** The network after the flood, or the same with the picked section rebuilt (simulated). */
export type CompareMode = 'after' | 'rebuilt'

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

function Bar({ children, tone }: { children: ReactNode; tone: 'question' | 'answer' | 'simulated' }) {
  return (
    <section aria-labelledby="answer-heading" className="answer" data-tone={tone} data-map-cover="top">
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
                ? `${whole(gain.residents_access_restored)} estimated residents get their road to ${scenario.target.name} back.`
                : `${whole(gain.residents_shorter_drive)} estimated residents reach ${scenario.target.name} ${whole(gain.minutes_saved_mean)} min sooner.`}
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
  return (
    <Bar tone={rebuilt ? 'simulated' : 'answer'}>
      <div className="answer__text">
        <h2 id="answer-heading" className="answer__title">
          {rebuilt ? `If section ${section.rank} is rebuilt` : `After the flood, section ${section.rank} is closed`}{' '}
          <span className="answer__place">{destination(section.name)}</span>
        </h2>
        <p className="answer__line" aria-live="polite">
          {!rebuilt && <span className="answer__if">If rebuilt: </span>}
          <Clause show={gain.residents_access_restored > 0}>
            <Num value={gain.residents_access_restored} testId="rebuilt-residents-access-restored" play={rebuilt} />{' '}
            estimated residents get road access back
          </Clause>
          {gain.residents_access_restored > 0 && gain.residents_shorter_drive > 0 && ' · '}
          <Clause show={gain.residents_shorter_drive > 0}>
            <Num value={gain.residents_shorter_drive} testId="rebuilt-residents-shorter-drive" play={rebuilt} />{' '}
            estimated residents reach the hospital{' '}
            <Num value={gain.minutes_saved_mean} unit="min" testId="rebuilt-minutes-saved" play={rebuilt} /> sooner
          </Clause>
          {gain.residents_access_restored === 0 && gain.residents_shorter_drive === 0 && (
            <span>On its own, rebuilding this section changes nobody's drive to the hospital.</span>
          )}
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
