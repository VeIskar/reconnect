import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'
import { SampleTag } from './SampleTag.tsx'

type SectionListProps = {
  /** In `rank` order. */
  sections: SectionView[]
  pickedSectionId: string | null
  sample: boolean
  onPick: (sectionId: string) => void
}

/**
 * M2 and demo click 3: every destroyed section, first the one whose rebuilding gives most.
 * The order and the numbers are the file's; nothing is sorted or added up here. The line
 * under the heading states the rule of the ranking (SPEC.md "Data contract"), because a row
 * with fewer residents can stand above one with more.
 */
export function SectionList({ sections, pickedSectionId, sample, onPick }: SectionListProps) {
  return (
    <section aria-labelledby="sections-heading" className="reveal flex min-h-0 flex-col">
      <h2 id="sections-heading" className="panel-heading">
        Destroyed road sections <SampleTag show={sample} />
      </h2>
      <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink-soft">
        Order: residents × minutes saved, plus 60 min for each resident whose road access is
        restored.
      </p>
      <ol
        role="list"
        aria-labelledby="sections-heading"
        className="-mx-1 mt-2 grid min-h-0 gap-1.5 overflow-y-auto px-1 pb-1"
      >
        {sections.map(({ section }) => {
          const gain = section.if_rebuilt
          return (
            <li key={section.id}>
              <button
                type="button"
                aria-pressed={section.id === pickedSectionId}
                onClick={() => onPick(section.id)}
                className="section-pick grid w-full grid-cols-[auto_1fr] items-start gap-x-3 rounded-xl border border-rule bg-raised px-3 py-1.5 text-left"
              >
                <span className="section-pick__rank" aria-hidden="true">
                  {section.rank}
                </span>
                <span className="grid gap-0.5">
                  <span className="text-[0.9375rem] leading-snug font-semibold text-ink">
                    {section.name}
                  </span>
                  <span className="text-sm leading-snug text-ink-soft">
                    {whole(gain.minutes_saved_mean)} min shorter for{' '}
                    {whole(gain.residents_shorter_drive)} estimated residents
                  </span>
                  {gain.residents_access_restored > 0 && (
                    <span className="text-sm leading-snug font-semibold text-ink">
                      Road access restored for {whole(gain.residents_access_restored)} estimated
                      residents
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
