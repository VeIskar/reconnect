import './help.css'
import { whole } from '../view/format.ts'
import { AssumptionsDrawer } from './AssumptionsDrawer.tsx'
import { BalanceCard } from './BalanceCard.tsx'
import { ChannelList } from './ChannelList.tsx'
import type { ReactNode } from 'react'
import type { Balance, Conditions, HelpDelta, HelpLead, HelpState, HelpView } from './types.ts'

type HelpTabProps = {
  view: HelpView | null
  /** Which block comes first; the session sets it when a use case is chosen. */
  lead: HelpLead
  /** The conditions the channels are rated on: the pressed state of the toggles. */
  conditions: Conditions
  onStateChange: (patch: Partial<HelpState>) => void
  onConditionsChange: (patch: Partial<Conditions>) => void
}

type ConditionKey = 'power' | 'mobile' | 'internet'

const CONDITION_CHOICES: { [K in ConditionKey]: { label: string; options: [Conditions[K], string][] } } = {
  power: { label: 'Power', options: [['on', 'On'], ['out', 'Out']] },
  mobile: { label: 'Mobile network', options: [['working', 'Working'], ['patchy', 'Patchy'], ['down', 'Down']] },
  internet: { label: 'Internet', options: [['working', 'Working'], ['down', 'Down']] },
}

function conditionPatch<K extends ConditionKey>(key: K, value: Conditions[K]): Partial<Conditions> {
  const patch: Partial<Conditions> = {}
  patch[key] = value
  return patch
}

/** One condition as a row of pressed-state buttons: "Power: On / Out". */
function ConditionToggle<K extends ConditionKey>(props: {
  name: K
  conditions: Conditions
  onConditionsChange: (patch: Partial<Conditions>) => void
}) {
  const { name, conditions, onConditionsChange } = props
  const { label, options } = CONDITION_CHOICES[name]
  const id = `help-condition-${name}`
  return (
    <div className="help-choice">
      <span id={id} className="help-choice__label">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="help-toggle">
        {options.map(([value, word]) => (
          <button
            key={value}
            type="button"
            aria-pressed={conditions[name] === value}
            onClick={() => onConditionsChange(conditionPatch(name, value))}
            className="help-toggle__option"
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  )
}

const litres = (value: number) => `${whole(value)} L`
const plural = (count: number, one: string, many: string) => (count === 1 ? one : many)

function change(delta: HelpDelta | null, gap: keyof HelpDelta, need: keyof HelpDelta) {
  return delta === null ? null : { gap: delta[gap], need: delta[need] }
}

/** Said on every card line that shows a slider's value: the user set it, nobody confirmed it. */
const ASSUMED = '(your assumption)'

/** "Runs out after 4.6 of 7 days", from the planner's own day count (one decimal). */
function waterDays(daysCovered: number | null, days: number): string | null {
  if (daysCovered === null) return null
  if (daysCovered >= days) return `Lasts the whole ${days} ${plural(days, 'day', 'days')}`
  return `Runs out after ${daysCovered} of ${days} ${plural(days, 'day', 'days')}`
}

/** The three water sliders in one short line: "20,000 L + 2,000 L/day, 7 days (your assumption)". */
function waterAssumed(state: HelpState): string {
  const { waterStockLitres: stock, waterDeliveryLitresPerDay: delivery, days } = state
  return `${litres(stock)} + ${litres(delivery)}/day, ${days} ${plural(days, 'day', 'days')} ${ASSUMED}`
}

/** The balances with a gap first, so what is short leads; otherwise the cards keep their order. */
function shortFirst(cards: { balance: Balance; card: ReactNode }[]): ReactNode[] {
  return [...cards.filter((c) => c.balance.gap > 0), ...cards.filter((c) => c.balance.gap === 0)].map((c) => c.card)
}

/**
 * The panel of the help tab: the planner's balances on assumptions the user sets. The cards
 * first, then how to reach the places, then the assumptions behind a closed drawer. When the
 * session leads with reach (the no-power use case), that block comes first, and stays first
 * while the toggles and sliders change.
 */
export function HelpTab({ view, lead, conditions, onStateChange, onConditionsChange }: HelpTabProps) {
  if (view === null) {
    return (
      <div className="help">
        <p className="help__banner">Illustrative planning scenario, not an operational forecast.</p>
        <h2 className="eyebrow">What they need</h2>
      </div>
    )
  }

  const reach = (
    <section aria-labelledby="help-reach-heading" className="help__block">
      <h2 id="help-reach-heading" className="eyebrow">
        How to reach them
      </h2>
      <div className="help-conditions">
        <ConditionToggle name="power" conditions={conditions} onConditionsChange={onConditionsChange} />
        <ConditionToggle name="mobile" conditions={conditions} onConditionsChange={onConditionsChange} />
        <ConditionToggle name="internet" conditions={conditions} onConditionsChange={onConditionsChange} />
      </div>
      <ChannelList channels={view.channels} />
    </section>
  )
  const reachFirst = lead === 'reach'

  return (
    <div className="help">
      <p className="help__banner">Illustrative planning scenario, not an operational forecast.</p>
      {reachFirst && reach}
      {/* No sample mark here: the masthead marks a fixture once for the whole screen. */}
      <section aria-labelledby="help-needs-heading" className="help__block">
        <h2 id="help-needs-heading" className="eyebrow">
          What they need
        </h2>
        <div className="help-cards">
          {shortFirst([
            {
              balance: view.result.shelter,
              card: (
                <BalanceCard
                  key="shelter"
                  id="help-card-shelter"
                  title="Places to stay"
                  balance={view.result.shelter}
                  amount={whole}
                  needLine={`${plural(view.result.shelter.need, 'estimated resident needs', 'estimated residents need')} a place to stay`}
                  detail={`${whole(view.result.shelter.available)} ${plural(view.result.shelter.available, 'place', 'places')} offered ${ASSUMED}`}
                  change={change(view.delta, 'shelterGap', 'shelterNeed')}
                />
              ),
            },
            {
              balance: view.result.water,
              card: (
                <BalanceCard
                  key="water"
                  id="help-card-water"
                  title="Water"
                  balance={view.result.water}
                  amount={litres}
                  needLine={`needed over ${view.result.water.days} ${plural(view.result.water.days, 'day', 'days')}`}
                  detail={waterDays(view.result.water.daysCovered, view.result.water.days)}
                  assumed={waterAssumed(view.result.state)}
                  change={change(view.delta, 'waterGap', 'waterNeed')}
                />
              ),
            },
            {
              balance: view.result.support,
              card: (
                <BalanceCard
                  key="support"
                  id="help-card-support"
                  title="Support"
                  balance={view.result.support}
                  amount={whole}
                  needLine={`${plural(view.result.support.need, 'estimated resident needs', 'estimated residents need')} extra support`}
                  detail={`Support teams can help ${whole(view.result.support.available)} ${ASSUMED}`}
                  change={change(view.delta, 'supportGap', 'supportNeed')}
                />
              ),
            },
          ])}
        </div>
      </section>

      {!reachFirst && reach}

      <AssumptionsDrawer state={view.result.state} onStateChange={onStateChange} />

      {view.area !== null && (
        <details className="help-drawer">
          <summary className="help-drawer__toggle">What exists in the area</summary>
          <div className="help-drawer__body">
            <ul className="help-area">
              {view.area.couldHost.map((item) => (
                <li key={item.label} className="help-area__item">
                  <span>{item.label}</span> <strong>{whole(item.count)}</strong>
                </li>
              ))}
            </ul>
            <p className="help__note">{view.area.note}</p>
          </div>
        </details>
      )}
    </div>
  )
}

