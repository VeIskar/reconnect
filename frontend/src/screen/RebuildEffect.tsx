import type { ReactNode } from 'react'
import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import { Figure } from './Figure.tsx'
import { SampleTag } from './SampleTag.tsx'

/** After the flood, the two side by side on a slider, or the simulated rebuild. */
export type CompareMode = 'after' | 'compare' | 'rebuilt'

type RebuildEffectProps = {
  view: SectionView
  sample: boolean
  mode: CompareMode
  onModeChange: (mode: CompareMode) => void
  onShowEvidence: () => void
}

function Num({ children }: { children: ReactNode }) {
  return <strong className="insight__num">{children}</strong>
}

/** "A and B", "A, B and C": the places behind a section, in the order the file lists them. */
function names(list: string[]): string {
  if (list.length <= 1) return list.join('')
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
}

/**
 * The human sentence of `if_rebuilt`. It only rewords the three numbers of the file: the
 * places that get their road back (`access` none) and the ones with a shorter drive
 * (`access` longer) are two separate groups, so "more" is true.
 */
function RecoveryInsight({ view }: { view: SectionView }) {
  const gain = view.section.if_rebuilt
  const restored = gain.residents_access_restored
  const shorter = gain.residents_shorter_drive
  const minutes = gain.minutes_saved_mean
  if (restored > 0 && shorter > 0) {
    return (
      <>
        <Num>{whole(restored)}</Num> estimated residents get their road to the hospital back,
        and <Num>{whole(shorter)}</Num> more reach it <Num>{whole(minutes)} min</Num> sooner.
      </>
    )
  }
  if (restored > 0) {
    return (
      <>
        <Num>{whole(restored)}</Num> estimated residents get their road to the hospital back.
      </>
    )
  }
  if (shorter > 0) {
    return (
      <>
        <Num>{whole(shorter)}</Num> estimated residents reach the hospital{' '}
        <Num>{whole(minutes)} min</Num> sooner on average.
      </>
    )
  }
  return <>Rebuilding this section alone gives no resident a shorter drive.</>
}

function Segment({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className="compare__option">
      {children}
    </button>
  )
}

/**
 * M3, the moment the demo is built around: what rebuilding the picked section gives, in the
 * three numbers of its `if_rebuilt`, with a sentence that says it in people. A card over
 * the top left of the map, beside the section it speaks about. Two states can be compared:
 * the network after the flood, and the same with this one section rebuilt. The second is a
 * model, and the card says so wherever it shows it.
 */
export function RebuildEffect({ view, sample, mode, onModeChange, onShowEvidence }: RebuildEffectProps) {
  const { section, places } = view
  const gain = section.if_rebuilt
  // Compare shows the rebuild on one side of the map, so the plate speaks of the rebuild.
  const rebuilt = mode !== 'after'
  return (
    <section aria-labelledby="rebuild-heading" className="recovery" data-mode={mode}>
      <div className="recovery__head">
        <h2 id="rebuild-heading" className="recovery__title">
          If section {section.rank} is rebuilt <SampleTag show={sample} />
        </h2>
        <p className="recovery__section">{section.name}</p>
      </div>

      <div role="group" aria-label="Compare the road network" className="compare">
        <Segment pressed={!rebuilt} onClick={() => onModeChange('after')}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h3.5M9.5 8H13M7 5.5l2 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          After the flood
        </Segment>
        <Segment pressed={mode === 'compare'} onClick={() => onModeChange('compare')}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1.5v13M3 8h3M10 8h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
          </svg>
          Compare
        </Segment>
        <Segment pressed={mode === 'rebuilt'} onClick={() => onModeChange('rebuilt')}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2.2 1.8" />
          </svg>
          Rebuilt, simulated
        </Segment>
      </div>

      <p className="insight" aria-live="polite">
        {rebuilt ? (
          <>
            {/* Holds the place of the sentence while the map draws the road back, so the
                card never shows a hole and never states the result before the map does. */}
            <span key="progress" className="insight__progress" aria-hidden="true">
              <span className="insight__progress-text">Reopening section {section.rank} in the model</span>
              <span className="insight__bar" />
            </span>
            <span key="rebuilt" className="insight__text">
              <RecoveryInsight view={view} />
            </span>
          </>
        ) : (
          <span key="after" className="insight__text insight__text--after">
            Closed since the flood.{' '}
            {places.length > 0 && <>{names(places.map((place) => place.name))} lie behind it.</>}
          </span>
        )}
      </p>

      <p className="recovery__figures-label" aria-hidden="true">
        {rebuilt ? 'Simulated gain' : 'Gain if rebuilt, not drawn on the map'}
      </p>
      <dl className="recovery__figures">
        <Figure
          size="sm"
          testId="rebuilt-residents-shorter-drive"
          value={gain.residents_shorter_drive}
          mark="picked"
          play={rebuilt}
        >
          estimated residents with a shorter drive
        </Figure>
        <Figure size="sm" testId="rebuilt-minutes-saved" value={gain.minutes_saved_mean} unit="min" play={rebuilt}>
          saved on average, per resident
        </Figure>
        <Figure
          size="sm"
          testId="rebuilt-residents-access-restored"
          value={gain.residents_access_restored}
          mark="picked"
          play={rebuilt}
        >
          estimated residents with road access restored
        </Figure>
      </dl>

      <div className="recovery__foot">
        <p className="recovery__caveat">
          Modelled from the road network and a population grid. Every other destroyed section
          stays closed.
        </p>
        <button type="button" onClick={onShowEvidence} className="primary-button">
          Show evidence
        </button>
      </div>
    </section>
  )
}
