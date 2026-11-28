import type { Scenario } from '../data/contract.ts'
import { isSampleData, observation, titleWithoutSampleMark } from '../view/sections.ts'
import { Wordmark } from './StatusScreens.tsx'

export function Masthead({ scenario }: { scenario: Scenario }) {
  const { activations } = observation(scenario)
  return (
    <header className="masthead flex items-center gap-5 border-b border-rule bg-surface px-5">
      <Wordmark />
      <span className="h-7 w-px bg-rule" aria-hidden="true" />
      <div className="min-w-0">
        <h1 className="flex items-center gap-x-3 text-xl leading-tight font-semibold whitespace-nowrap">
          {titleWithoutSampleMark(scenario)}
          {isSampleData(scenario) && (
            <span className="rounded-md bg-sample px-2.5 py-1 text-base leading-none font-bold tracking-wide text-sample-ink uppercase">
              Sample data
            </span>
          )}
        </h1>
        <p className="text-sm text-ink-soft">
          Road access to {scenario.target.name}
          {activations.length > 0 &&
            (isSampleData(scenario)
              ? ` · modelled on Copernicus EMS ${activations.join(', ')}`
              : ` · Copernicus EMS activation ${activations.join(', ')}`)}
        </p>
      </div>
      {isSampleData(scenario) && (
        <p className="ml-auto max-w-[25.5rem] rounded-lg border border-sample px-3 py-1.5 text-sm leading-snug text-pretty text-ink">
          Roads, sections and numbers are written by hand to test this screen. None of it comes
          from a satellite or a survey.
        </p>
      )}
    </header>
  )
}
