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

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT_MONTHS = ['Jan', 'Feb', 'March', 'April', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']

/**
 * "2024-09-25T09:59:00" as "25 September 2024", or "25 Sept 2024" when short. Read from the
 * text of the value, like `acquiredAt`, so no time zone can move the day.
 */
export function acquiredDay(acquired: string, short = false): string {
  const [year, month, day] = acquired.slice(0, 10).split('-').map(Number)
  const name = (short ? SHORT_MONTHS : MONTHS)[month - 1]
  if (name === undefined || !Number.isFinite(day) || !Number.isFinite(year)) return acquired.slice(0, 10)
  return `${day} ${name} ${year}`
}
