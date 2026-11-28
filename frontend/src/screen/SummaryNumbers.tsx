import type { Source, Summary } from '../data/contract.ts'
import { acquiredDay, whole } from '../view/format.ts'

type SummaryNumbersProps = {
  summary: Summary
  /** The Copernicus product the damage comes from, named under the numbers; none for sample data. */
  source?: Source
}

/**
 * The three numbers of M1, as two short lines: who has no modelled road, who drives longer.
 * Each is `summary` of the scenario file, never a sum made here. Context for the answer above
 * the map, so it stays small; one line under them names where the damage comes from.
 */
export function SummaryNumbers({ summary, source }: SummaryNumbersProps) {
  return (
    <section aria-labelledby="summary-heading" className="summary reveal">
      <h2 id="summary-heading" className="eyebrow">
        What the flood changed
      </h2>
      <dl className="summary__lines">
        <div className="summary__line" data-mark="none">
          <dt className="sr-only">estimated residents with no modelled road access</dt>
          <dd>
            <strong data-testid="summary-residents-no-road-access">
              {whole(summary.residents_no_road_access)}
            </strong>{' '}
            <span aria-hidden="true">estimated residents with no modelled road to the hospital</span>
          </dd>
        </div>
        <div className="summary__line" data-mark="longer">
          <dt className="sr-only">estimated residents with a longer modelled drive</dt>
          <dd>
            <strong data-testid="summary-residents-longer-drive">
              {whole(summary.residents_longer_drive)}
            </strong>{' '}
            <span aria-hidden="true">estimated residents have a longer modelled drive, by</span>{' '}
            <strong data-testid="summary-extra-minutes">{whole(summary.extra_minutes_mean)} min</strong>{' '}
            <span aria-hidden="true">on average</span>
          </dd>
        </div>
      </dl>
      {source !== undefined && (
        <p className="summary__source">
          Copernicus EMS {source.activation} · {source.sensor} · {acquiredDay(source.acquired, true)}
        </p>
      )}
    </section>
  )
}
