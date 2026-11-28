import type { Balance } from './types.ts'

type BalanceCardProps = {
  /** Unique within the page: names the card's heading. */
  id: string
  title: string
  balance: Balance
  /** The card's unit on a number: "82" or "43,050 L". */
  amount: (value: number) => string
  /** What the need counts, after its number: "estimated residents need a place to stay". */
  needLine: string
  /** One quiet line of what is there, or null. */
  detail: string | null
  /** The slider values behind the card in one line, marked as the user's assumption. */
  assumed?: string
  /** The change of the gap and the need since the last step, or null. */
  change: { gap: number; need: number } | null
}

/** "+5" or "−700 L"; a true minus sign, so the screen reader says "minus". */
function signed(value: number, amount: (value: number) => string): string {
  return `${value > 0 ? '+' : '−'}${amount(Math.abs(value))}`
}

function Status({ balance, amount }: { balance: Balance; amount: (value: number) => string }) {
  switch (balance.status) {
    case 'covered':
      return (
        <p className="help-status" data-tone="ok">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="help-status__check">
            <path d="M2.5 8.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
          covered
        </p>
      )
    case 'partial':
      return (
        <p className="help-status" data-tone="short">
          short by {amount(balance.gap)}
        </p>
      )
    case 'uncovered':
      return (
        <p className="help-status" data-tone="none">
          nothing available
        </p>
      )
    case 'no-demand':
      return (
        <p className="help-status" data-tone="quiet">
          no need in these assumptions
        </p>
      )
  }
}

/**
 * One balance of the planner: the need as the one big number, then whether it is covered in
 * words. Every number here is a calculation on the user's assumptions and says so.
 */
export function BalanceCard({ id, title, balance, amount, needLine, detail, assumed, change }: BalanceCardProps) {
  const changed = change !== null && (change.gap !== 0 || change.need !== 0)
  return (
    <article className="help-card" data-status={balance.status} aria-labelledby={id}>
      <div className="help-card__head">
        <h3 id={id} className="help-card__title">
          {title}
        </h3>
        <span className="help-calculated">calculated from your assumptions</span>
      </div>
      <p className="help-card__figure">
        <strong className="help-card__num">{amount(balance.need)}</strong>{' '}
        <span className="help-card__need">{needLine}</span>
      </p>
      <Status balance={balance} amount={amount} />
      {balance.status !== 'no-demand' && detail !== null && <p className="help-card__detail">{detail}</p>}
      {balance.status !== 'no-demand' && assumed !== undefined && <p className="help-card__detail">{assumed}</p>}
      {changed && (
        <p className="help-card__change" aria-live="polite">
          Since your last change:{' '}
          {change.gap !== 0 ? `gap ${signed(change.gap, amount)}` : `need ${signed(change.need, amount)}`}
        </p>
      )}
    </article>
  )
}
