import type { Scenario } from '../data/contract.ts'
import { observation } from '../view/sections.ts'

type LayerSwitchProps = {
  scenario: Scenario
  sample: boolean
  on: boolean
  onToggle: () => void
}

/** Demo click 2: the one control that shows and hides everything Copernicus observed. */
export function LayerSwitch({ scenario, sample, on, onToggle }: LayerSwitchProps) {
  const { activations, sensors, dates } = observation(scenario)
  const product = `Copernicus EMS ${activations.join(', ')}, ${sensors.join(', ')}`
  return (
    <div className="layer-control" data-on={on}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby="layer-switch-source"
        onClick={onToggle}
        className="layer-switch"
      >
        <span className="layer-switch__label">Copernicus damage layer</span>
        <span className="layer-switch__state" aria-hidden="true">
          {on ? 'On' : 'Off'}
        </span>
        <span className="layer-switch__track" aria-hidden="true">
          <span className="layer-switch__thumb" />
        </span>
      </button>
      <ol className="data-chain" aria-label="From satellite to ranking">
        {['Copernicus EMS', 'OSM roads', 'GHSL residents', 'Ranking'].map((step, index) => (
          <li key={step} className="data-chain__link">
            {index > 0 && (
              <svg viewBox="0 0 16 16" className="data-chain__arrow" aria-hidden="true">
                <path d="M2 8h10M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
              </svg>
            )}
            <span className="data-chain__step">{step}</span>
          </li>
        ))}
      </ol>
      {/* A fixture borrows the name of a real product; the caption must not let the
          hand-written damage pass for what that product shows. */}
      <p id="layer-switch-source" className="layer-control__source">
        {sample && <strong className="layer-control__sample">Sample layer, written by hand. </strong>}
        {sample ? 'The real one: ' : 'Graded road damage: '}
        {product}, <span className="whitespace-nowrap">{dates.join(', ')}</span>
      </p>
    </div>
  )
}
