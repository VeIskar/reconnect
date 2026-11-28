import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import { Figure } from './Figure.tsx'
import { SampleTag } from './SampleTag.tsx'

type RebuildEffectProps = {
  view: SectionView
  sample: boolean
  onShowEvidence: () => void
}

/**
 * M3: what rebuilding the picked section gives, in the three numbers of its `if_rebuilt`.
 * A strip across the top of the map, above the highlighted section, as the legend is a
 * strip across its bottom. It says that the numbers are a model, because they are.
 */
export function RebuildEffect({ view, sample, onShowEvidence }: RebuildEffectProps) {
  const { section } = view
  const gain = section.if_rebuilt
  return (
    <section
      aria-labelledby="rebuild-heading"
      className="rebuild-effect reveal absolute inset-x-0 top-0 border-b border-rule bg-surface px-5 py-3.5"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="rebuild-heading" className="panel-heading panel-heading--strong text-picked">
          If section {section.rank} is rebuilt <SampleTag show={sample} />
        </h2>
        <button
          type="button"
          onClick={onShowEvidence}
          className="primary-button -mt-1 min-h-11 flex-none rounded-lg px-4 text-base font-semibold"
        >
          Show evidence
        </button>
      </div>
      <dl className="mt-1 grid grid-cols-3 gap-4">
        <Figure
          layout="stack"
          testId="rebuilt-residents-shorter-drive"
          value={whole(gain.residents_shorter_drive)}
          mark="picked"
        >
          estimated residents with a shorter drive
        </Figure>
        <Figure
          layout="stack"
          testId="rebuilt-minutes-saved"
          value={whole(gain.minutes_saved_mean)}
          unit="min"
        >
          saved on average, per resident
        </Figure>
        <Figure
          layout="stack"
          testId="rebuilt-residents-access-restored"
          value={whole(gain.residents_access_restored)}
          mark="picked"
        >
          estimated residents with road access restored
        </Figure>
      </dl>
      <p className="mt-3 text-sm leading-snug text-ink-mute">
        Modelled from the road network and a population grid. Every other destroyed section
        stays closed.
      </p>
    </section>
  )
}
