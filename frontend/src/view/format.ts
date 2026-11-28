const WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** 4818 as "4,818": digits grouped the English way, never rounded to "4.8k". */
export function whole(value: number): string {
  return WHOLE.format(value)
}

/**
 * "2024-09-25T09:59:00" as "2024-09-25 09:59". The value is shown as the EMS product list
 * gives it: it names no time zone, so the screen does not invent one by parsing it as a date.
 */
export function acquiredAt(acquired: string): string {
  return acquired.replace('T', ' ').slice(0, 16)
}
