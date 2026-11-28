import type { Summary } from '../data/contract.ts'
import { whole } from '../view/format.ts'

type SummaryNumbersProps = {
  summary: Summary
}

/**
 * The three numbers of M1, as two short lines: who lost the road, who drives longer. Each is
 * `summary` of the scenario file, never a sum made here. Context for the answer above the
 * map, so it stays small.
 */
export function SummaryNumbers({ summary }: SummaryNumbersProps) {
  return (
    <section aria-labelledby="summary-heading" className="summary reveal">
      <h2 id="summary-heading" className="eyebrow">
        What the flood changed
      </h2>
      <dl className="summary__lines">
        <div className="summary__line" data-mark="none">
          <dt className="sr-only">estimated residents with no road access</dt>
          <dd>
            <strong data-testid="summary-residents-no-road-access">
              {whole(summary.residents_no_road_access)}
            </strong>{' '}
            <span aria-hidden="true">estimated residents cut off from the hospital</span>
          </dd>
        </div>
        <div className="summary__line" data-mark="longer">
          <dt className="sr-only">estimated residents with a longer drive</dt>
          <dd>
            <strong data-testid="summary-residents-longer-drive">
              {whole(summary.residents_longer_drive)}
            </strong>{' '}
            <span aria-hidden="true">estimated residents drive longer, by</span>{' '}
            <strong data-testid="summary-extra-minutes">{whole(summary.extra_minutes_mean)} min</strong>{' '}
            <span aria-hidden="true">on average</span>
          </dd>
        </div>
      </dl>
    </section>
  )
}
