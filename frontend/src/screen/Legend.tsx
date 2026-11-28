import type { ReactNode } from 'react'
import type { Scenario } from '../data/contract.ts'
import { observation } from '../view/sections.ts'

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

type LegendProps = {
  scenario: Scenario
  sample: boolean
  layerOn: boolean
  /** True while a section is picked: its marks join the key. */
  picked: boolean
  /** True while the picked section is drawn rebuilt (the key shows the rebuilt sign). */
  restored: boolean
}

/**
 * The sources tab: the map key, where the data comes from, how the model reads it and the
 * rule of the ranking. The map labels its own story; this is for whoever asks.
 */
export function Legend({ scenario, sample, layerOn, picked, restored }: LegendProps) {
  const { activations, sensors, dates } = observation(scenario)
  const product = `Copernicus EMS ${activations.join(', ')}, ${sensors.join(', ')}, ${dates.join(', ')}`
  return (
    <div className="sources-panel">
      <h2 className="eyebrow">Map key</h2>
      <section aria-label="Map legend" className="legend">
        {layerOn && (
          <ul role="list" className="legend__entries">
            <Entry sample={<span className="legend-section">1</span>}>Destroyed: closed</Entry>
            {restored && (
              <Entry
                sample={
                  <span className="legend-section legend-section--rebuilt">
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#111" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                }
              >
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
            <Entry sample={<span className="legend-dot legend-dot--longer" />}>
              Place with a longer drive
            </Entry>
            <Entry sample={<span className="legend-dot legend-dot--none" />}>
              Place with no road access
            </Entry>
            <Entry sample={<span className="legend-dot legend-dot--back" />}>
              Place whose road is back once rebuilt (simulated)
            </Entry>
            {picked && (
              <Entry sample={<span className="legend-dot legend-dot--behind" data-restored={restored} />}>
                Place behind the picked section
              </Entry>
            )}
          </ul>
        )}
        <ul role="list" className="legend__entries">
          <Entry sample={<span className="legend-sign">H</span>}>Hospital, the destination</Entry>
          <Entry sample={<span className="legend-dot" />}>Place</Entry>
          <Entry sample={<Line kind="major" />}>Main road</Entry>
          <Entry sample={<Line kind="mid" />}>Local road</Entry>
          <Entry sample={<Line kind="minor" />}>Track</Entry>
        </ul>
      </section>
      <h2 className="eyebrow">Sources and method</h2>
      <section aria-label="Sources and method" className="sources-panel__notes">
        <div className="map-key__notes">
          <p>
            {sample ? 'Sample layer, written by hand. The real one: ' : 'Graded road damage: '}
            {product}.
          </p>
          <p>Roads from OpenStreetMap, residents estimated from the GHSL population grid.</p>
          <p>
            Order: residents × minutes saved, plus 60 min for each resident whose road access is
            restored.
          </p>
          {layerOn && (
            <>
              <p>Destroyed roads are closed. Damaged and Possibly damaged roads are routed as open.</p>
              <p>
                No observation: outside the assessed areas or not analysed. Routed as open; nobody
                has checked that they can be driven.
              </p>
            </>
          )}
          <p>Road access is modelled; the hospital's own operation is not part of the model.</p>
        </div>
      </section>
    </div>
  )
}
