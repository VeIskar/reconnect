import type { Summary } from '../data/contract.ts'
import { whole } from '../view/format.ts'
import { Figure } from './Figure.tsx'
import { SampleTag } from './SampleTag.tsx'

type SummaryNumbersProps = {
  summary: Summary
  sample: boolean
}

/** The three numbers of M1. Each is `summary` of the scenario file, never a sum made here. */
export function SummaryNumbers({ summary, sample }: SummaryNumbersProps) {
  return (
    <section aria-labelledby="summary-heading" className="reveal">
      <h2 id="summary-heading" className="panel-heading">
        What the flood changed <SampleTag show={sample} />
      </h2>
      <dl className="mt-2 grid gap-1.5">
        <Figure
          layout="row"
          testId="summary-residents-longer-drive"
          value={whole(summary.residents_longer_drive)}
          mark="longer"
        >
          estimated residents with a longer drive
        </Figure>
        <Figure
          layout="row"
          testId="summary-extra-minutes"
          value={whole(summary.extra_minutes_mean)}
          unit="min"
        >
          longer on average, per resident
        </Figure>
        <Figure
          layout="row"
          testId="summary-residents-no-road-access"
          value={whole(summary.residents_no_road_access)}
          mark="none"
        >
          estimated residents with no road access
        </Figure>
      </dl>
    </section>
  )
}
