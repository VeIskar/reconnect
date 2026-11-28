import type { ReactNode } from 'react'

function Entry({ sample, children }: { sample: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className="grid w-7 flex-none place-items-center" aria-hidden="true">
        {sample}
      </span>
      {children}
    </li>
  )
}

function Line({ kind }: { kind: string }) {
  return <span className={`legend-line legend-line--${kind}`} />
}

const ROW = 'flex flex-wrap gap-x-4 gap-y-1'

type LegendProps = {
  layerOn: boolean
  /** True while a section is picked: its marks join the legend. */
  picked: boolean
}

/**
 * What the marks on the map mean, as a strip along its bottom edge. Each sample is drawn
 * like the mark itself. The damage rows come and go with the layer.
 */
export function Legend({ layerOn, picked }: LegendProps) {
  return (
    <section
      aria-label="Map legend"
      className="absolute inset-x-0 bottom-0 grid gap-1.5 border-t border-rule bg-surface px-4 py-2 text-[0.8125rem] leading-5 text-ink-soft"
    >
      {layerOn && (
        <>
          <ul role="list" className={`reveal ${ROW}`}>
            <Entry sample={<span className="legend-section">1</span>}>Destroyed: closed</Entry>
            <Entry sample={<span className="legend-warning legend-warning--damaged" />}>
              Damaged: open
            </Entry>
            <Entry sample={<span className="legend-warning legend-warning--possible" />}>
              Possibly damaged: open
            </Entry>
            <Entry sample={<Line kind="unobserved" />}>No observation: assumed open</Entry>
          </ul>
          <ul role="list" className={`reveal ${ROW}`}>
            <Entry sample={<span className="legend-dot legend-dot--longer" />}>
              Place with a longer drive
            </Entry>
            <Entry sample={<span className="legend-dot legend-dot--none" />}>
              Place with no road access
            </Entry>
            {picked && (
              <Entry sample={<span className="legend-dot legend-dot--behind" />}>
                Place behind the picked section
              </Entry>
            )}
          </ul>
        </>
      )}
      <ul role="list" className={ROW}>
        <Entry sample={<span className="legend-sign">H</span>}>Hospital, the destination</Entry>
        <Entry sample={<span className="legend-dot" />}>Place</Entry>
        <Entry sample={<Line kind="major" />}>Main road</Entry>
        <Entry sample={<Line kind="mid" />}>Local road</Entry>
        <Entry sample={<Line kind="minor" />}>Track</Entry>
      </ul>
    </section>
  )
}
