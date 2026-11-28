// The map in help mode: the places of the help tab, each labelled with its estimated
// residents and the water it needs per day. The litres are the help model's arithmetic on the
// user's assumptions, so the label says "calculated"; they are never a forecast.

import type { LonLat } from '../data/contract.ts'
import type { HelpMapLayer, PlaceNeed } from '../help/types.ts'
import { whole } from '../view/format.ts'

export type HelpLabel = { name: string; detail: string }

/** "Bielice" over "70 estimated residents · 1,050 L water/day, calculated". */
export function helpLabel(need: PlaceNeed): HelpLabel {
  const residents = `${whole(need.residents)} estimated ${need.residents === 1 ? 'resident' : 'residents'}`
  const litres = need.waterLitresPerDay
  const water =
    litres > 0 ? `${whole(litres)} L water/day, calculated` : 'no water need in these assumptions'
  return { name: need.name, detail: `${residents} · ${water}` }
}

/**
 * What the camera holds in help mode: the help places and the hospital (where help would come
 * from and the valley between), as the plan story does; nothing for an empty scope.
 */
export function helpPoints({ places }: HelpMapLayer, target: LonLat): LonLat[] {
  if (places.length === 0) return []
  return [...places.map((place): LonLat => [place.lon, place.lat]), target]
}
