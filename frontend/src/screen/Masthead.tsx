import type { Scenario } from '../data/contract.ts'
import { isSampleData, observation, titleWithoutSampleMark } from '../view/sections.ts'
import { Wordmark } from './StatusScreens.tsx'

type MastheadProps = {
  scenario: Scenario
  /** Starts the guided pitch; absent where the screen has no pitch to give. */
  onPresent?: () => void
}

export function Masthead({ scenario, onPresent }: MastheadProps) {
  const { activations } = observation(scenario)
  const sample = isSampleData(scenario)
  return (
    <header className="masthead">
      <Wordmark />
      <span className="masthead__divider" aria-hidden="true" />
      <div className="masthead__title">
        <h1 className="masthead__h1">
          {titleWithoutSampleMark(scenario)}
          {sample && <span className="sample-badge">Sample data</span>}
        </h1>
        <p className="masthead__sub">
          Road access to {scenario.target.name}
          {activations.length > 0 &&
            (sample
              ? ` · modelled on Copernicus EMS ${activations.join(', ')}`
              : ` · Copernicus EMS activation ${activations.join(', ')}`)}
        </p>
      </div>
      {sample && (
        <p className="masthead__disclosure">
          Roads, sections and numbers are written by hand to test this screen. None of it comes
          from a satellite or a survey.
        </p>
      )}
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
