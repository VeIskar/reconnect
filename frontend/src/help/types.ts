// The help tab's shapes: the planner's arithmetic (public/planner/src/model.js, guidance.js) as
// TypeScript types. Every number of a HelpResult is a demo calculation on assumptions the user
// sets, never a forecast.

export type Scope = 'cut-off' | 'longer-or-cut-off' | 'all' | 'custom'

export type HelpState = {
  scope: Scope
  customPlaceIds: string[]
  affectedPct: number
  shelterPct: number
  days: number
  waterLitresPerPersonDay: number
  supportPct: number
  waterStockLitres: number
  waterDeliveryLitresPerDay: number
  supportCapacity: number
  placesPublicBuildings: number
  placesTouristAccommodation: number
  placesNeighbourTowns: number
}

/** The number keys of a HelpState: the sliders. */
export type HelpNumberKey = Exclude<keyof HelpState, 'scope' | 'customPlaceIds'>

export type BalanceStatus = 'no-demand' | 'covered' | 'uncovered' | 'partial'

export type Balance = {
  need: number
  available: number
  gap: number
  surplus: number
  coveragePct: number | null
  status: BalanceStatus
}

export type WaterBalance = Balance & { dailyNeed: number; daysCovered: number | null; days: number }

export type HelpResult = {
  state: HelpState
  placeIds: string[]
  placesInScope: number
  residentsInScope: number
  cutOffPlaces: number
  cutOffResidents: number
  affected: number
  shelter: Balance
  water: WaterBalance
  support: Balance
  gaps: number
}

export type HelpDelta = {
  affected: number
  shelterGap: number
  shelterNeed: number
  waterGap: number
  waterNeed: number
  supportGap: number
  supportNeed: number
}

export type Conditions = {
  power: 'on' | 'out'
  mobile: 'working' | 'patchy' | 'down'
  internet: 'working' | 'down'
  phase: 'warning' | 'response' | 'recovery'
}

export type ChannelStatus = 'usable' | 'limited' | 'not-usable'

export type RatedChannel = {
  id: string
  name: string
  example: string
  kind: 'digital' | 'broadcast' | 'physical'
  status: ChannelStatus
  reasons: string[]
}

/** Which block of the help panel comes first: how to reach people, or what they need. */
export type HelpLead = 'reach' | 'needs'

export type UseCaseId = 'wot-two-villages' | 'no-power' | 'valley-wide'

export type UseCase = {
  id: UseCaseId
  label: string
  sentence: string
  state: HelpState
  conditions: Conditions
}

export type PlaceNeed = {
  placeId: string
  name: string
  residents: number
  access: 'none' | 'longer' | 'unchanged'
  lon: number
  lat: number
  waterLitresPerDay: number
}

/** What OpenStreetMap maps in the area; only for the real file, never for a sample. */
export type AreaFacts = { couldHost: { label: string; count: number }[]; note: string }

export type HelpView = {
  useCase: UseCaseId | null
  result: HelpResult
  delta: HelpDelta | null
  channels: RatedChannel[]
  places: PlaceNeed[]
  area: AreaFacts | null
  sample: boolean
}

/** What the map needs in help mode. */
export type HelpMapLayer = { places: PlaceNeed[] }
