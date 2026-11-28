import { whole } from '../view/format.ts'
import type { SectionView } from '../view/sections.ts'

type SectionListProps = {
  /** In `rank` order. */
  sections: SectionView[]
  pickedSectionId: string | null
  /** The sections of the repair plan on the switch, marked on their plates. */
  planSectionIds?: string[]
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
      <span className="section-pick__destination">
        {name.slice(0, comma)}
        <span className="sr-only">,</span>{' '}
      </span>
      <span className="section-pick__via">{name.slice(comma + 1).trimStart()}</span>
    </span>
  )
}

/**
 * M2 and demo click 3: every destroyed section, first the one whose rebuilding gives most.
 * The order and the numbers are the file's; nothing is sorted or added up here. The first
 * row is drawn larger, since it is the answer to "which road first". The rule of the ranking
 * (SPEC.md "Data contract") is stated in the map key, one click away.
 */
export function SectionList({ sections, pickedSectionId, planSectionIds = [], onPick }: SectionListProps) {
  return (
    <section aria-labelledby="sections-heading" className="sections reveal">
      <div className="sections__head">
        <h2 id="sections-heading" className="eyebrow">
          Destroyed road sections
        </h2>
        <p className="sections__why">
          Ranked by people helped: getting someone's road back counts more than a shorter drive.
        </p>
        {sections.some(
          ({ section }, at) =>
            at > 0 &&
            planSectionIds.includes(section.id) &&
            section.if_rebuilt.residents_access_restored === 0 &&
            section.if_rebuilt.residents_shorter_drive === 0,
        ) && (
          <p className="sections__together">
            Sections marked "in plan" give nothing alone but reconnect villages together: see
            the repair plan.
          </p>
        )}
      </div>
      <ol role="list" aria-labelledby="sections-heading" className="sections__list">
        {sections.map(({ section }, index) => {
          const gain = section.if_rebuilt
          const first = index === 0
          const none = gain.residents_shorter_drive === 0 && gain.residents_access_restored === 0
          // A section that changes nobody's drive on its own stays in the list, as a small
          // plate: the file ranks it, and hiding it would hide how much was destroyed.
          if (none && !first) {
            const firstNone = sections.findIndex(
              ({ section: other }, at) =>
                at > 0 &&
                other.if_rebuilt.residents_shorter_drive === 0 &&
                other.if_rebuilt.residents_access_restored === 0,
            )
            const noneCount = sections.filter(
              ({ section: other }, at) =>
                at > 0 &&
                other.if_rebuilt.residents_shorter_drive === 0 &&
                other.if_rebuilt.residents_access_restored === 0,
            ).length
            return (
              <li
                key={section.id}
                className="sections__item"
                data-none="true"
                data-first-none={index === firstNone}
                data-none-label={`No modelled effect on hospital access when rebuilt alone (${noneCount})`}
              >
                <button
                  type="button"
                  aria-pressed={section.id === pickedSectionId}
                  onClick={() => onPick(section.id)}
                  className="section-chip"
                  data-in-plan={planSectionIds.includes(section.id)}
                >
                  <span className="section-chip__rank" aria-hidden="true">
                    {section.rank}
                  </span>
                  <span className="section-chip__name">
                    <SectionName name={section.name} />
                  </span>
                  {planSectionIds.includes(section.id) && (
                    <span className="section-chip__plan">in plan</span>
                  )}
                  <span className="sr-only">: no change on its own</span>
                </button>
              </li>
            )
          }
          return (
            <li key={section.id} className="sections__item">
              <button
                type="button"
                aria-pressed={section.id === pickedSectionId}
                onClick={() => onPick(section.id)}
                className="section-pick"
                data-first={first}
                data-in-plan={planSectionIds.includes(section.id)}
              >
                <span className="section-pick__rank" aria-hidden="true">
                  {section.rank}
                </span>
                <span className="section-pick__body">
                  <SectionName name={section.name} />
                  {gain.residents_access_restored > 0 && (
                    <span className="section-pick__restore">
                      Road access restored for {whole(gain.residents_access_restored)} estimated
                      residents
                    </span>
                  )}
                  <span className="section-pick__gain">
                    <strong>{whole(gain.minutes_saved_mean)}</strong> min shorter for{' '}
                    <strong>{whole(gain.residents_shorter_drive)}</strong> estimated residents
                  </span>
                </span>
                <Chevron />
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
