import { useEffect, useMemo, useRef, useState } from 'react'
import type { UseCaseId } from '../help/types.ts'
import type { Scenario } from '../data/contract.ts'
import type { DemoAction, DemoState } from '../state/demoState.ts'
import type { PlanChoice } from '../view/plans.ts'
import { isSampleData, type SectionView } from '../view/sections.ts'
import {
  END_CARD,
  SAMPLE_MARK,
  actionsToReach,
  coldOpen,
  pitchSteps,
  reached,
  type CompareMode,
  type PitchStep,
} from './pitchSteps.ts'
import { Wordmark } from './StatusScreens.tsx'
import './pitch.css'

export type { CompareMode } from './pitchSteps.ts'

export type PitchModeProps = {
  scenario: Scenario
  /** In rank order. */
  sections: SectionView[]
  /** The current state of the app. */
  demo: DemoState
  dispatch: (action: DemoAction) => void
  mode: CompareMode
  setMode: (mode: CompareMode) => void
  setPlan: (choice: PlanChoice) => void
  /** Steps without a plan or a use case return the screen to its first tab. */
  setTab: (tab: 'damage' | 'plan' | 'sources') => void
  /** A help step opens the help tab on its use case. */
  setHelp: (useCase: UseCaseId) => void
  onExit: () => void
}

/** Fields where the arrow keys and Space belong to the field, not to the pitch. */
function ownsKeys(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'radio', 'reset', 'submit'].includes(target.type)
  }
  return target.getAttribute('role') === 'slider'
}

/** Elements that Space presses: the pitch leaves Space to them. */
function pressable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest('button, a[href], summary, [role="button"], [role="switch"], [role="tab"]') !== null
  )
}

function SampleMark({ show }: { show: boolean }) {
  if (!show) return null
  return <p className="pitch-sample">{SAMPLE_MARK}</p>
}

function SimulatedTag() {
  return <span className="pitch-simulated">Simulated</span>
}

/** The no-access sign of the map: a red disc with a white bar. */
function NoAccessMark() {
  return (
    <svg viewBox="0 0 40 40" className="pitch-open__mark" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="var(--color-closed)" stroke="var(--color-ink)" strokeWidth="3" />
      <rect x="9" y="16.5" width="22" height="7" fill="#fff" />
    </svg>
  )
}

/** The longer-drive place of the map: an orange dot. */
function LongerMark() {
  return (
    <svg viewBox="0 0 40 40" className="pitch-open__mark" aria-hidden="true">
      <circle cx="20" cy="20" r="12" fill="var(--color-longer)" stroke="var(--color-ink)" strokeWidth="3" />
    </svg>
  )
}

function ColdOpenFrame({ scenario, step, onAdvance }: { scenario: Scenario; step: PitchStep; onAdvance: () => void }) {
  const opening = coldOpen(scenario)
  return (
    <section aria-label={`Pitch: ${step.name}`} className="pitch-frame pitch-open" onClick={onAdvance}>
      <div className="pitch-frame__top">
        <Wordmark />
        <SampleMark show={isSampleData(scenario)} />
      </div>
      <div className="pitch-frame__body">
        <h2 className="pitch-open__headline pitch-in">{opening.headline}</h2>
        <ul className="pitch-open__rows">
          {opening.rows.map((row) => (
            <li key={row.mark} className="pitch-open__row pitch-in">
              {row.mark === 'none' ? <NoAccessMark /> : <LongerMark />}
              <strong className="pitch-open__value">{row.value}</strong>
              <span className="pitch-open__text">{row.text}</span>
            </li>
          ))}
        </ul>
        <p className="pitch-open__question pitch-in">
          {opening.question}
        </p>
      </div>
      {/* The question as the board would sign it: a closure with no number yet. */}
      <svg viewBox="0 0 200 200" className="pitch-open__sign" aria-hidden="true">
        <circle cx="100" cy="100" r="92" fill="#fff" stroke="#111" strokeWidth="6" />
        <circle cx="100" cy="100" r="78" fill="none" stroke="var(--color-closed)" strokeWidth="22" />
        <text x="100" y="134" textAnchor="middle" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="104" fill="#111">?</text>
      </svg>
    </section>
  )
}

function EndFrame({ sample, step, onAdvance }: { sample: boolean; step: PitchStep; onAdvance: () => void }) {
  return (
    <section aria-label={`Pitch: ${step.name}`} className="pitch-frame pitch-end" onClick={onAdvance}>
      <div className="pitch-frame__top">
        <Wordmark />
        <SampleMark show={sample} />
      </div>
      <div className="pitch-frame__body">
        <h2 className="pitch-end__headline pitch-in">{END_CARD.headline}</h2>
        <div className="pitch-end__blocks">
          {END_CARD.blocks.map((block) => (
            <section key={block.title} className="pitch-end__block pitch-in">
              <h3 className="pitch-end__title">{block.title}</h3>
              <ul className="pitch-end__lines">
                {block.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  )
}

function Arrow({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="pitch-band__icon">
      <path
        d={direction === 'right' ? 'M4 12h14M12 5l7 7-7 7' : 'M20 12H6M12 5l-7 7 7 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="square"
      />
    </svg>
  )
}

/**
 * The guided pitch over the working screen. Each step drives the real app to its own state
 * (layer, picked section, evidence, map mode) and lays a caption the back of the room can
 * read along the bottom of the map; the first and last steps are full-screen board frames.
 * → PageDown Space go on, ← PageUp go back, Home starts over, Esc leaves.
 */
export function PitchMode({ scenario, sections, demo, dispatch, mode, setMode, setPlan, setTab, setHelp, onExit }: PitchModeProps) {
  const steps = useMemo(() => pitchSteps(scenario, sections), [scenario, sections])
  const [index, setIndex] = useState(0)
  const at = Math.min(index, steps.length - 1)
  const step = steps[at]
  const sample = isSampleData(scenario)
  const last = at === steps.length - 1

  // Each step drives the app once, when it starts; after that the presenter may click
  // freely. The refs keep a double-run effect (StrictMode) from toggling twice.
  const drivenStep = useRef<number | null>(null)
  const modeStep = useRef<number | null>(null)

  useEffect(() => {
    if (drivenStep.current === at) return
    drivenStep.current = at
    modeStep.current = null
    // A help step opens the help tab on its use case. A step with neither a plan nor a use case
    // speaks about the damage: leaving a plan or help step (back, Home) must not leave that tab
    // under its caption.
    if (step.help !== null) setHelp(step.help)
    else if (step.plan === null) setTab('damage')
    for (const action of actionsToReach(demo, step.target)) dispatch(action)
  }, [at, step, demo, dispatch, setTab, setHelp])

  // The mode follows once the pick has landed, so it is set for the section the step picked.
  useEffect(() => {
    if (step.mode === null || modeStep.current === at || !reached(demo, step.target)) return
    modeStep.current = at
    if (step.plan !== null) setPlan(step.plan)
    if (mode !== step.mode) setMode(step.mode)
  }, [at, step, demo, mode, setMode, setPlan, setTab])

  const next = () => (last ? onExit() : setIndex(at + 1))
  const back = () => setIndex(Math.max(0, at - 1))

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      const inField = ownsKeys(event.target)
      let act: (() => void) | null = null
      switch (event.key) {
        case 'PageDown':
          act = next
          break
        case 'ArrowRight':
          if (!inField) act = next
          break
        case ' ':
          if (!inField && !pressable(event.target)) act = next
          break
        case 'PageUp':
          act = back
          break
        case 'ArrowLeft':
          if (!inField) act = back
          break
        case 'Home':
          if (!inField) act = () => setIndex(0)
          break
        case 'Escape':
          // An open evidence sheet takes Escape for itself and closes; the pitch stays.
          if (!demo.evidenceOpen) act = onExit
          break
      }
      if (act === null) return
      event.preventDefault()
      // Captured on the window, so the map does not also pan on the arrow keys.
      event.stopPropagation()
      act()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  useEffect(() => {
    document.body.classList.add('pitch-active')
    return () => document.body.classList.remove('pitch-active')
  }, [])

  useEffect(() => {
    document.body.dataset.pitchStep = step.id
    return () => {
      delete document.body.dataset.pitchStep
    }
  }, [step.id])

  const frame = step.kind === 'frame'

  return (
    <div className="pitch" data-step={step.id}>
      {step.id === 'cold-open' && <ColdOpenFrame scenario={scenario} step={step} onAdvance={next} />}
      {step.id === 'end' && <EndFrame sample={sample} step={step} onAdvance={next} />}

      <div className="pitch-band" data-kind={step.kind} data-map-cover="bottom">
        {!frame && (
          <p key={step.id} className="pitch-band__caption">
            {step.simulated && <SimulatedTag />}
            <span>{step.caption}</span>
          </p>
        )}
        <div className="pitch-band__side">
          {!frame && <SampleMark show={sample} />}
          <div className="pitch-band__controls">
            <p className="pitch-band__count">
              {at + 1} / {steps.length}
            </p>
            <button type="button" className="pitch-band__button" aria-label="Previous step" onClick={back} disabled={at === 0}>
              <Arrow direction="left" />
            </button>
            <button type="button" className="pitch-band__button" aria-label="Next step" onClick={next}>
              <Arrow direction="right" />
            </button>
            <button type="button" className="pitch-band__button" aria-label="Exit pitch mode" onClick={onExit}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="pitch-band__icon">
                <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="square" />
              </svg>
            </button>
          </div>
          <p className="pitch-band__keys" aria-hidden="true">
            → next · ← back · Esc exit
          </p>
        </div>
      </div>

      <p className="pitch-live" aria-live="polite">
        {step.simulated ? `Simulated. ${step.caption}` : step.caption}
      </p>
    </div>
  )
}
