import type { ReactNode } from 'react'
import { whole } from '../view/format.ts'
import { LIMITS } from './limits.ts'
import type { HelpNumberKey, HelpState, Scope } from './types.ts'

type AssumptionsDrawerProps = {
  state: HelpState
  onStateChange: (patch: Partial<HelpState>) => void
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many)

const FORMAT = {
  pct: (v: number) => `${v}%`,
  days: (v: number) => `${v} ${plural(v, 'day', 'days')}`,
  litres: (v: number) => `${whole(v)} L`,
  litresPerDay: (v: number) => `${whole(v)} L/day`,
  people: (v: number) => `${whole(v)} ${plural(v, 'person', 'people')}`,
  places: (v: number) => `${whole(v)} ${plural(v, 'place', 'places')}`,
}

type Slider = { key: HelpNumberKey; label: string; format: (value: number) => string; hint: string }

/** The planner's sliders (public/planner/src/app.js), in three groups. */
const EVENT: Slider[] = [
  { key: 'affectedPct', label: 'Estimated residents affected', format: FORMAT.pct, hint: 'Of the estimated residents in scope. Not a casualty count.' },
  { key: 'days', label: 'Planning horizon', format: FORMAT.days, hint: 'How long the plan has to last.' },
]

const NEEDS: Slider[] = [
  { key: 'shelterPct', label: 'Need a place to stay', format: FORMAT.pct, hint: 'Of the affected: cannot stay at home or with family.' },
  {
    key: 'waterLitresPerPersonDay',
    label: 'Water per person',
    format: FORMAT.litresPerDay,
    hint: 'For every affected resident. Reference: the Sphere target of at least 15 L a day; not a Polish norm.',
  },
  { key: 'supportPct', label: 'Need extra support', format: FORMAT.pct, hint: 'Of the affected: older age, reduced mobility, regular medicines.' },
]

const RESOURCES: Slider[] = [
  { key: 'waterStockLitres', label: 'Water in stock', format: FORMAT.litres, hint: 'Bottled or tanked water ready on day one.' },
  { key: 'waterDeliveryLitresPerDay', label: 'Water delivered per day', format: FORMAT.litresPerDay, hint: 'Deliveries that can reach the places in scope.' },
  { key: 'supportCapacity', label: 'Support teams can help', format: FORMAT.people, hint: 'Care, medicines or transport, counted in people.' },
  { key: 'placesPublicBuildings', label: 'Schools and public buildings', format: FORMAT.places, hint: 'Confirmed by the municipality as ready to open.' },
  { key: 'placesTouristAccommodation', label: 'Hotels and guest houses', format: FORMAT.places, hint: 'Places (beds) the owners have confirmed.' },
  { key: 'placesNeighbourTowns', label: 'Offered by neighbouring towns', format: FORMAT.places, hint: 'Outside the valley; needs transport.' },
]

const SCOPES: { scope: Scope; label: string }[] = [
  { scope: 'cut-off', label: 'Cut off' },
  { scope: 'longer-or-cut-off', label: 'Cut off or longer modelled drive' },
  { scope: 'all', label: 'Whole valley' },
]

function Range({ slider, value, onStateChange }: { slider: Slider; value: number; onStateChange: AssumptionsDrawerProps['onStateChange'] }) {
  const { key, label, format, hint } = slider
  const limit = LIMITS[key]
  const id = `help-${key}`
  return (
    <div className="help-slider">
      <label htmlFor={id} className="help-slider__label">
        <span>{label}</span>
        <span className="help-slider__value">{format(value)}</span>
      </label>
      <input
        id={id}
        type="range"
        min={limit.min}
        max={limit.max}
        step={limit.step}
        value={value}
        aria-valuetext={format(value)}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const patch: Partial<HelpState> = {}
          patch[key] = Number(event.target.value)
          onStateChange(patch)
        }}
        className="help-slider__input"
      />
      <p id={`${id}-hint`} className="help-slider__hint">
        {hint}
      </p>
    </div>
  )
}

function Group({ title, sliders, state, onStateChange, children }: AssumptionsDrawerProps & { title: string; sliders: Slider[]; children?: ReactNode }) {
  return (
    <fieldset className="help-drawer__group">
      <legend className="eyebrow">{title}</legend>
      {children}
      {sliders.map((slider) => (
        <Range key={slider.key} slider={slider} value={state[slider.key]} onStateChange={onStateChange} />
      ))}
    </fieldset>
  )
}

/**
 * The planner's assumptions, closed until asked for: the event, the needs, the resources.
 * Every change goes up as `{ key: value }`; the cards answer from the new result.
 */
export function AssumptionsDrawer({ state, onStateChange }: AssumptionsDrawerProps) {
  return (
    <details className="help-drawer">
      <summary className="help-drawer__toggle">Change assumptions</summary>
      <div className="help-drawer__body">
        <Group title="The event" sliders={EVENT} state={state} onStateChange={onStateChange}>
          <div className="help-choice">
            <span id="help-scope-label" className="help-choice__label">
              Which places
            </span>
            <div role="group" aria-labelledby="help-scope-label" className="help-toggle">
              {SCOPES.map(({ scope, label }) => (
                <button
                  key={scope}
                  type="button"
                  aria-pressed={state.scope === scope}
                  onClick={() => onStateChange({ scope })}
                  className="help-toggle__option"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Group>
        <Group title="Needs" sliders={NEEDS} state={state} onStateChange={onStateChange} />
        <Group title="Resources" sliders={RESOURCES} state={state} onStateChange={onStateChange} />
        {state.affectedPct < 100 && (
          <p className="help__note">
            Each place on the map is rounded on its own, so with less than 100% affected the
            places may not add up exactly to the cards.
          </p>
        )}
      </div>
    </details>
  )
}
