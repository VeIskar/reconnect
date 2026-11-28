import { useLayoutEffect, type RefObject } from 'react'
import { whole } from '../view/format.ts'

// Short enough that every number is final well inside the 1 s budget of SPEC.md "Speed".
const COUNT_MS = 700

/** Rewrites the digits React rendered; the node stays React's, only its text moves. */
function write(node: Text, value: number): void {
  node.nodeValue = whole(value)
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Counts the number in `ref` up from 0 to `target` when it arrives or `play` turns true.
 * Only a way of showing the value arrive: React renders `target` (so the server render
 * holds the real value), and the count rewrites the text of that same node before the
 * browser paints, for 700 ms, ending on exactly what React rendered. The figures are not a
 * live region, so the passing values are never announced. With reduced motion, or `play`
 * false, the number stands still.
 */
export function useCountUp(ref: RefObject<HTMLElement | null>, target: number, play: boolean): void {
  useLayoutEffect(() => {
    const text = ref.current?.firstChild
    if (!(text instanceof Text)) return
    // Every run starts from the real value, so an early return never leaves an old number.
    write(text, target)
    if (!play || target === 0 || reducedMotion()) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_MS)
      const eased = 1 - (1 - progress) ** 3
      write(text, progress < 1 ? Math.round(target * eased) : target)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    write(text, 0)
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ref, target, play])
}
