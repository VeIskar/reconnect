import type { ReactNode } from 'react'

function Entry({ sample, children }: { sample: ReactNode; children: ReactNode }) {
  return (
    <li className="legend__entry">
      <span className="legend__sample" aria-hidden="true">
        {sample}
      </span>
      {children}
    </li>
  )
}

function Line({ kind }: { kind: string }) {
  return <span className={`legend-line legend-line--${kind}`} />
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="legend__group reveal">
      <p className="legend__label">{label}</p>
      <ul role="list" className="legend__entries">
        {children}
      </ul>
    </div>
  )
}

type LegendProps = {
  layerOn: boolean
  /** True while a section is picked: its marks join the legend. */
  picked: boolean
  /** True while the picked section is drawn rebuilt (the legend shows the rebuilt sign). */
  restored: boolean
}

/**
 * What the marks on the map mean, in a quiet panel at its bottom left. Each sample is drawn
 * like the mark itself. The damage rows come and go with the layer.
 */
export function Legend({ layerOn, picked, restored }: LegendProps) {
  return (
    <section aria-label="Map legend" className="legend" data-picked={picked} data-layer={layerOn ? 'on' : 'off'}>
      {layerOn && (
        <>
          <Group label="Damage">
            <Entry sample={<span className="legend-section">1</span>}>Destroyed: closed</Entry>
            {restored && (
              <Entry sample={<span className="legend-section legend-section--rebuilt">1</span>}>
                Rebuilt: simulated
              </Entry>
            )}
            <Entry sample={<span className="legend-warning legend-warning--damaged" />}>
              Damaged: open
            </Entry>
            <Entry sample={<span className="legend-warning legend-warning--possible" />}>
              Possibly damaged: open
            </Entry>
            <Entry sample={<Line kind="unobserved" />}>No observation: assumed open</Entry>
          </Group>
          <Group label="Places">
            <Entry sample={<span className="legend-dot legend-dot--longer" />}>
              Place with a longer drive
            </Entry>
            <Entry sample={<span className="legend-dot legend-dot--none" />}>
              Place with no road access
            </Entry>
            {picked && (
              <Entry sample={<span className="legend-dot legend-dot--behind" data-restored={restored} />}>
                Place behind the picked section
              </Entry>
            )}
          </Group>
        </>
      )}
      <div className="legend__group legend__group--base">
        <p className="legend__label">Map</p>
        <ul role="list" className="legend__entries">
          <Entry sample={<span className="legend-sign">H</span>}>Hospital, the destination</Entry>
          <Entry sample={<span className="legend-dot" />}>Place</Entry>
          <Entry sample={<Line kind="major" />}>Main road</Entry>
          <Entry sample={<Line kind="mid" />}>Local road</Entry>
          <Entry sample={<Line kind="minor" />}>Track</Entry>
        </ul>
      </div>
    </section>
  )
}
