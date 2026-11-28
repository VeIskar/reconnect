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
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby="layer-switch-source"
        onClick={onToggle}
        className="layer-switch flex min-h-14 w-full items-center gap-3 rounded-xl border border-rule bg-raised px-4 text-left"
      >
        <span className="grow text-lg leading-tight font-semibold whitespace-nowrap">
          Copernicus damage layer
        </span>
        <span className="w-7 text-sm font-bold tracking-wide text-ink-soft uppercase" aria-hidden="true">
          {on ? 'On' : 'Off'}
        </span>
        <span className="layer-switch__track" aria-hidden="true">
          <span className="layer-switch__thumb" />
        </span>
      </button>
      {/* A fixture borrows the name of a real product; the caption must not let the
          hand-written damage pass for what that product shows. */}
      <p id="layer-switch-source" className="mt-1.5 px-1 text-sm leading-snug text-ink-mute">
        {sample && <strong className="font-semibold text-sample">Sample layer, written by hand. </strong>}
        {sample ? 'The real one: ' : 'Graded road damage: '}
        {product}, <span className="whitespace-nowrap">{dates.join(', ')}</span>
      </p>
    </div>
  )
}
