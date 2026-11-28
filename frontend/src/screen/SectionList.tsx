import { useEffect, useRef, useState } from 'react'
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

/** Lower case, no diacritics: "Stronie Śląskie" is found by "slaskie". */
function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/**
 * M2 and demo click 3: every destroyed section, first the one whose rebuilding gives most.
 * The order and the numbers are the file's; nothing is sorted or added up here. The sections
 * that help are full rows; the ones that change nobody's drive on their own wait in a low
 * drawer under them, quiet, with a field that finds a village. Every section stays an item
 * of the one list, in rank order.
 */
export function SectionList({ sections, pickedSectionId, planSectionIds = [], onPick }: SectionListProps) {
  const [query, setQuery] = useState('')
  const listRef = useRef<HTMLOListElement>(null)
  const isNone = (view: SectionView, at: number) =>
    at > 0 &&
    view.section.if_rebuilt.residents_shorter_drive === 0 &&
    view.section.if_rebuilt.residents_access_restored === 0
  const noneCount = sections.filter(isNone).length
  const drawer = noneCount > 0
  const wanted = plain(query.trim())
  const matches = (name: string) => wanted !== '' && plain(name).includes(wanted)
  const inPlanNone = sections.some((view, at) => isNone(view, at) && planSectionIds.includes(view.section.id))

  // The first match comes into view inside the drawer; nothing is hidden.
  useEffect(() => {
    if (wanted === '') return
    listRef.current?.querySelector('[data-match="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [wanted])

  return (
    <section aria-labelledby="sections-heading" className="sections reveal">
      <div className="sections__head">
        <h2 id="sections-heading" className="eyebrow">
          Destroyed road sections
        </h2>
        <p className="sections__why">
          Ranked by people helped: getting someone's road back counts more than a shorter drive.
        </p>
      </div>
      {drawer && (
        <div className="sections__find">
          <label htmlFor="find-village" className="sections__find-label">
            Find a village
          </label>
          <input
            id="find-village"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="sections__find-input"
            placeholder="e.g. Stojkow"
            autoComplete="off"
          />
        </div>
      )}
      <ol
        ref={listRef}
        role="list"
        aria-labelledby="sections-heading"
        className="sections__list"
        data-drawer={drawer}
      >
        {sections.map((view, index) => {
          const { section } = view
          const gain = section.if_rebuilt
          const first = index === 0
          const inPlan = planSectionIds.includes(section.id)
          if (isNone(view, index)) {
            const comma = section.name.indexOf(',')
            const place = comma < 0 ? section.name : section.name.slice(0, comma)
            const via = comma < 0 ? '' : section.name.slice(comma + 1).trim()
            return (
              <li key={section.id} className="sections__item" data-none="true">
                <button
                  type="button"
                  aria-pressed={section.id === pickedSectionId}
                  onClick={() => onPick(section.id)}
                  className="section-quiet"
                  data-in-plan={inPlan}
                  data-match={matches(section.name)}
                >
                  <span className="section-quiet__rank">{section.rank}</span>
                  <span className="section-quiet__name">
                    {' '}
                    <strong>
                      {place}
                      {comma < 0 ? '' : ','}
                    </strong>{' '}
                    {via}
                  </span>
                  {inPlan && <span className="section-quiet__plan">in plan</span>}
                </button>
              </li>
            )
          }
          return (
            <li
              key={section.id}
              className="sections__item"
              data-drawer-label={
                drawer && first
                  ? `${noneCount} more · no effect on their own${inPlanNone ? ' · yellow: in the repair plan' : ''}`
                  : undefined
              }
            >
              <button
                type="button"
                aria-pressed={section.id === pickedSectionId}
                onClick={() => onPick(section.id)}
                className="section-pick"
                data-first={first}
                data-in-plan={inPlan}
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
