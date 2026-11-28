import type { ReactNode } from 'react'

type FigureProps = {
  /** The number as the scenario file gives it, already formatted. */
  value: string
  unit?: string
  testId: string
  /** Draws the mark that the same group of places carries on the map. */
  mark?: 'longer' | 'none' | 'picked'
  /** "row" reads as a sentence, number first; "stack" puts the words under the number. */
  layout: 'row' | 'stack'
  children: ReactNode
}

/** One number of the scenario with the words that say what it counts. Goes inside a `<dl>`. */
export function Figure({ value, unit, testId, mark, layout, children }: FigureProps) {
  const row = layout === 'row'
  return (
    <div className={row ? 'grid grid-cols-[7.25rem_1fr] items-center gap-x-2' : 'flex flex-col gap-1.5'}>
      {/* A figure without a mark keeps the room of one, so the words of all figures line up. */}
      <dt className="order-2 flex items-start gap-2 text-sm leading-snug text-ink-soft">
        <span className="figure-mark" data-mark={mark ?? 'blank'} aria-hidden="true" />
        <span>{children}</span>
      </dt>
      <dd
        data-testid={testId}
        className={`order-1 flex items-baseline leading-none font-bold tracking-tight whitespace-nowrap text-ink tabular-nums ${
          row ? 'h-7 text-[1.75rem]' : 'h-8 text-[2rem]'
        }`}
      >
        {/* In a row the digits end at one edge whether or not a unit follows them. */}
        <span className={row ? 'w-20 text-right' : undefined}>{value}</span>
        {unit !== undefined && (
          <span className="ml-1 text-base font-semibold tracking-normal text-ink-soft">{unit}</span>
        )}
      </dd>
    </div>
  )
}
