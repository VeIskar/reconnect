import { useRef, type ReactNode } from 'react'
import { whole } from '../view/format.ts'
import { useCountUp } from './useCountUp.ts'

type FigureProps = {
  /** The number as the scenario file gives it. */
  value: number
  unit?: string
  testId: string
  /** Draws the mark that the same group of places carries on the map. */
  mark?: 'longer' | 'none' | 'picked'
  /** "hero" is the one number a block is about; "md" and "sm" stand beside it. */
  size: 'hero' | 'md' | 'sm'
  /** Count the number up from 0 when it arrives. */
  play?: boolean
  children: ReactNode
}

/** One number of the scenario with the words that say what it counts. Goes inside a `<dl>`. */
export function Figure({ value, unit, testId, mark, size, play = true, children }: FigureProps) {
  const digits = useRef<HTMLSpanElement>(null)
  useCountUp(digits, value, play)
  return (
    <div className="figure" data-size={size}>
      <dt className="figure__label">
        {mark !== undefined && <span className="figure-mark" data-mark={mark} aria-hidden="true" />}
        <span>{children}</span>
      </dt>
      <dd data-testid={testId} className="figure__value">
        <span ref={digits}>{whole(value)}</span>
        {unit !== undefined && <span className="figure__unit">{unit}</span>}
      </dd>
    </div>
  )
}
