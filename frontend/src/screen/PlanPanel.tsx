import type { Scenario } from '../data/contract.ts'
import { whole } from '../view/format.ts'
import { helpsAlone, type PlanView } from '../view/plans.ts'
import type { SectionView } from '../view/sections.ts'

type PlanPanelProps = {
  scenario: Scenario
  /** In `rank` order. */
  sections: SectionView[]
  plan: PlanView
}

/** "Stara Morawa, bridge" → "Stara Morawa" and "bridge". */
function splitName(name: string): [string, string] {
  const comma = name.indexOf(',')
  return comma < 0 ? [name, ''] : [name.slice(0, comma), name.slice(comma + 1).trim()]
}

/**
 * The repair-plan tab: which sections the plan rebuilds, how long they are, and which places
 * stand behind them. Every value is a field of the file; nothing is added up here.
 */
export function PlanPanel({ scenario, sections, plan }: PlanPanelProps) {
  const inPlan = sections.filter((view) => plan.sectionIds.includes(view.section.id))
  const places = scenario.places.filter((place) => plan.placeIds.includes(place.id))
  return (
    <div className="plan-panel">
      <section aria-labelledby="plan-sections-heading">
        <h2 id="plan-sections-heading" className="eyebrow">
          {plan.choice === 'all' ? 'Every destroyed section' : 'Sections to rebuild'}
        </h2>
        <ol className="plan-panel__list">
          {inPlan.slice(0, 8).map(({ section }) => {
            const [place, via] = splitName(section.name)
            return (
              <li key={section.id} className="plan-panel__row">
                <span className="plan-panel__rank" aria-hidden="true">
                  {section.rank}
                </span>
                <span className="plan-panel__name">
                  <strong>{place}</strong>
                  {via !== '' && <span>{via}</span>}
                  {plan.choice !== 'all' && plan.repairs > 1 && !helpsAlone(section.if_rebuilt) && (
                    <span className="plan-panel__alone">alone: no effect</span>
                  )}
                </span>
                <span className="plan-panel__length">{whole(section.length_m)} m</span>
              </li>
            )
          })}
        </ol>
        {inPlan.length > 8 && <p className="plan-panel__more">and {inPlan.length - 8} more</p>}
        <p className="plan-panel__total">
          {whole(plan.lengthM)} m in total
          {plan.sameAsAll && plan.choice !== 'all' && ` · the same hospital access as rebuilding all ${whole(sections.length)}`}
        </p>
      </section>

      {places.length > 0 && (
        <section aria-labelledby="plan-places-heading">
          <h2 id="plan-places-heading" className="eyebrow">
            Places behind these sections
          </h2>
          <ul className="plan-panel__places">
            {places.map((place) => (
              <li key={place.id} className="plan-panel__place" data-access={place.access}>
                <strong>{place.name}</strong>
                <span>
                  {whole(place.residents)} estimated residents ·{' '}
                  {place.minutes_after === null
                    ? 'cut off after the flood'
                    : `${place.minutes_after} min right after the flood, ${place.minutes_before} before`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="plan-panel__note">
        Each option is the best set for that number of repairs in the model, not a work order.
        Modelled from the road network and a population grid.
      </p>
    </div>
  )
}
