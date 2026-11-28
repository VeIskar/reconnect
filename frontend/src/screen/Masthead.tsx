import type { Scenario } from '../data/contract.ts'
import { isSampleData, titleWithoutSampleMark } from '../view/sections.ts'
import { Wordmark } from './StatusScreens.tsx'

type MastheadProps = {
  scenario: Scenario
  /** Starts the guided pitch; absent where the screen has no pitch to give. */
  onPresent?: () => void
}

/**
 * The scenario's title, what it is about, and, for the hand-written fixture, the one place
 * that says so: a single explicit mark instead of a tag on every block (testers stopped
 * trusting a screen that said "sample" seven times).
 */
export function Masthead({ scenario, onPresent }: MastheadProps) {
  const sample = isSampleData(scenario)
  return (
    <header className="masthead">
      <Wordmark />
      <div className="masthead__title">
        <h1 className="masthead__h1">
          {titleWithoutSampleMark(scenario)}
          {sample && <> <span className="sample-badge">Sample data</span></>}
        </h1>
      </div>
      {sample && (
        <p className="masthead__disclosure">
          Road sections and numbers written by hand, modelled on Copernicus satellite damage mapping.
        </p>
      )}
      <a href="/planner/index.html" target="_blank" rel="noopener" className="planner-link">
        Planner <span className="planner-link__tag">concept</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      {onPresent !== undefined && (
        <button type="button" onClick={onPresent} className="present-button">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
          </svg>
          Present
        </button>
      )}
    </header>
  )
}
