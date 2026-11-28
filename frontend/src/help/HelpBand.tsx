import { whole } from '../view/format.ts'
import type { HelpResult, HelpView, UseCase, UseCaseId } from './types.ts'

type HelpBandProps = {
  view: HelpView | null
  useCases: UseCase[]
  onUseCase: (id: UseCaseId) => void
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many)

/**
 * Who the tab is about: everyone in scope, then how many of them have no modelled road. When
 * every place in scope is cut off, the cut-off residents are the headline on their own.
 */
function headline(result: HelpResult): string {
  if (result.placesInScope === 0) return 'No place in this scope'
  const everyone = `${whole(result.residentsInScope)} estimated residents in ${whole(result.placesInScope)} ${plural(result.placesInScope, 'place', 'places')}`
  if (result.cutOffResidents === 0) return everyone
  if (result.cutOffPlaces === result.placesInScope) return `${everyone} with no modelled road`
  return `${everyone}, ${whole(result.cutOffResidents)} of them with no modelled road`
}

/**
 * The band over the map on the help tab, in the place of the answer band: who needs help,
 * the sentence of the use case on screen, and the use cases as one-click presets.
 */
export function HelpBand({ view, useCases, onUseCase }: HelpBandProps) {
  if (view === null) {
    return (
      <section aria-labelledby="help-heading" className="answer" data-tone="answer" data-map-cover="top">
        <div className="answer__text">
          <h2 id="help-heading" className="answer__title">
            How do we help the people who are cut off, until the road is back?
          </h2>
        </div>
      </section>
    )
  }

  const active = useCases.find((useCase) => useCase.id === view.useCase)
  const { result } = view
  let line = 'How do we help them until the road is back?'
  if (active !== undefined) line = active.sentence
  else if (result.placesInScope === 0) line = 'Pick a use case, or choose the places under Change assumptions.'

  return (
    <section aria-labelledby="help-heading" className="answer help-band" data-tone="answer" data-map-cover="top">
      <div className="answer__text">
        <h2 id="help-heading" className="answer__title">
          {headline(result)}
        </h2>
        <p className="answer__line">{line}</p>
      </div>
      {useCases.length > 0 && (
        <div className="answer__actions">
          <div role="group" aria-label="Use cases" className="plans help-band__cases">
            {useCases.map((useCase) => (
              <button
                key={useCase.id}
                type="button"
                aria-pressed={useCase.id === view.useCase}
                onClick={() => onUseCase(useCase.id)}
                className="plans__option"
              >
                {useCase.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
