/** The tabs of the screen: one job each. */
export type Tab = 'damage' | 'plan' | 'help' | 'sources'

const TABS: readonly Tab[] = ['damage', 'plan', 'help', 'sources']

/**
 * The tab the address asks for with `?tab=`, so a link or a screenshot can open one directly.
 * Anything else opens the damage tab, and so does the plan tab of a file without plans.
 */
export function initialTab(search: string, hasPlans: boolean): Tab {
  const asked = new URLSearchParams(search).get('tab')
  const tab = TABS.find((candidate) => candidate === asked) ?? 'damage'
  return tab === 'plan' && !hasPlans ? 'damage' : tab
}
