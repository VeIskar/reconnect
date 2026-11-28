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

/** The arrow of a detour sign: a thick shaft and an open head, drawn, not a glyph. */
function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="section-pick__chevron" aria-hidden="true">
      <path d="M3 12h15M12 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="square" strokeLinejoin="miter" />
    </svg>
  )
}

/**
 * The name as a detour board sets it: the destination large, the rest of the name small
 * under it. Split at the first comma; the comma and a space stay in the first part, so the
 * text reads exactly as the file writes it.
 */
function SectionName({ name }: { name: string }) {
  const comma = name.indexOf(',')
  if (comma < 0) return <span className="section-pick__name">{name}</span>
  return (
    <span className="section-pick__name">
      <span className="section-pick__destination">{name.slice(0, comma + 1)} </span>
      <span className="section-pick__via">{name.slice(comma + 1).trimStart()}</span>
    </span>
  )
}

/**
 * M2 and demo click 3: every destroyed section, first the one whose rebuilding gives most.
 * The order and the numbers are the file's; nothing is sorted or added up here. The first
 * row is drawn larger, since it is the answer to "which road first". The line under the
 * heading states the rule of the ranking (SPEC.md "Data contract"), because a row with
 * fewer residents can stand above one with more.
 */
export function SectionList({ sections, pickedSectionId, sample, onPick }: SectionListProps) {
  return (
    <section aria-labelledby="sections-heading" className="sections reveal">
      <div className="sections__head">
        <h2 id="sections-heading" className="eyebrow">
          Destroyed road sections <SampleTag show={sample} />
        </h2>
        <p className="sections__cue">
          {pickedSectionId === null
            ? 'Pick a section to simulate its rebuild.'
            : 'Pick another section to compare.'}
        </p>
      </div>
      <ol role="list" aria-labelledby="sections-heading" className="sections__list">
        {sections.map(({ section }, index) => {
          const gain = section.if_rebuilt
          const first = index === 0
          return (
            <li key={section.id} className="sections__item">
              <button
                type="button"
                aria-pressed={section.id === pickedSectionId}
                onClick={() => onPick(section.id)}
                className="section-pick"
                data-first={first}
              >
                <span className="section-pick__rank" aria-hidden="true">
                  {section.rank}
                </span>
                <span className="section-pick__body">
                  <SectionName name={section.name} />
                  <span className="section-pick__gain">
                    <strong>{whole(gain.minutes_saved_mean)}</strong> min shorter for{' '}
                    <strong>{whole(gain.residents_shorter_drive)}</strong> estimated residents
                  </span>
                  {gain.residents_access_restored > 0 && (
                    <span className="section-pick__restore">
                      Road access restored for {whole(gain.residents_access_restored)} estimated
                      residents
                    </span>
                  )}
                </span>
                {/* Last in the text, so the row still reads rank, name, gain; drawn on top. */}
                {first && <span className="section-pick__first">Rebuild first</span>}
                <Chevron />
              </button>
            </li>
          )
        })}
      </ol>
      <p className="sections__rule">
        Order: residents × minutes saved, plus 60 min for each resident whose road access is
        restored.
      </p>
    </section>
  )
}
