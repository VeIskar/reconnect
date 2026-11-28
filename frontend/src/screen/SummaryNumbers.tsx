import type { Summary } from '../data/contract.ts'
import { Figure } from './Figure.tsx'
import { SampleTag } from './SampleTag.tsx'

type SummaryNumbersProps = {
  summary: Summary
  sample: boolean
}

/**
 * The three numbers of M1. Each is `summary` of the scenario file, never a sum made here.
 * Three equal rows, number left and words right: what changed is context; the board below
 * carries the answer.
 */
export function SummaryNumbers({ summary, sample }: SummaryNumbersProps) {
  return (
    <section aria-labelledby="summary-heading" className="summary reveal">
      <h2 id="summary-heading" className="eyebrow">
        What the flood changed <SampleTag show={sample} />
      </h2>
      <dl className="summary__figures">
        <Figure
          size="sm"
          testId="summary-residents-longer-drive"
          value={summary.residents_longer_drive}
          mark="longer"
        >
          estimated residents with a longer drive
        </Figure>
        <Figure size="sm" testId="summary-extra-minutes" value={summary.extra_minutes_mean} unit="min">
          longer on average, per resident
        </Figure>
        <Figure
          size="sm"
          testId="summary-residents-no-road-access"
          value={summary.residents_no_road_access}
          mark="none"
        >
          estimated residents with no road access
        </Figure>
      </dl>
    </section>
  )
}
