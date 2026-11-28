// The planner's arithmetic, ported 1:1 from public/planner/src/model.js (model.test.ts runs the
// original next to it and expects equal results). Pure functions, no DOM, no I/O.
//
// Every number this file produces is a demo calculation on assumptions the user sets. It is not
// a forecast: the scale of the event is a share of the estimated residents of the places in
// scope, never a function of rainfall, wind or water depth.

import type { Place } from '../data/contract.ts'
import { LIMITS } from './limits.ts'
import type {
  Balance,
  HelpDelta,
  HelpNumberKey,
  HelpResult,
  HelpState,
  Scope,
  WaterBalance,
} from './types.ts'

const SCOPES: readonly Scope[] = ['cut-off', 'longer-or-cut-off', 'all', 'custom']

export type PresetName = 'cut-off-villages' | 'valley-wide'

const PRESETS: Record<PresetName, Omit<HelpState, 'customPlaceIds'>> = {
  'cut-off-villages': {
    scope: 'cut-off',
    affectedPct: 100,
    shelterPct: 30,
    days: 7,
    waterLitresPerPersonDay: 15,
    supportPct: 15,
    waterStockLitres: 25000,
    waterDeliveryLitresPerDay: 3000,
    supportCapacity: 40,
    placesPublicBuildings: 0,
    placesTouristAccommodation: 80,
    placesNeighbourTowns: 60,
  },
  'valley-wide': {
    scope: 'all',
    affectedPct: 30,
    shelterPct: 15,
    days: 7,
    waterLitresPerPersonDay: 15,
    supportPct: 10,
    waterStockLitres: 100000,
    waterDeliveryLitresPerDay: 30000,
    supportCapacity: 120,
    placesPublicBuildings: 200,
    placesTouristAccommodation: 300,
    placesNeighbourTowns: 0,
  },
}

function clampNumber(value: unknown, limit: { min: number; max: number }): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return limit.min
  return Math.min(limit.max, Math.max(limit.min, Math.round(n)))
}

/** Bring any input into range: unknown keys dropped, NaN and Infinity to the minimum. */
export function sanitize(state: Partial<HelpState>): HelpState {
  const raw = state as Record<string, unknown>
  const numbers = {} as Record<HelpNumberKey, number>
  for (const key of Object.keys(LIMITS) as HelpNumberKey[]) {
    numbers[key] = clampNumber(raw[key], LIMITS[key])
  }
  const scope = SCOPES.find((s) => s === raw.scope) ?? 'cut-off'
  const ids = raw.customPlaceIds
  const customPlaceIds = Array.isArray(ids)
    ? Array.from(new Set(ids.filter((id): id is string => typeof id === 'string')))
    : []
  return { ...numbers, scope, customPlaceIds }
}

export function presetState(name: PresetName): HelpState {
  return sanitize({ ...PRESETS[name], customPlaceIds: [] })
}

/** Place ids in scope. Cut-off and longer drive come from the Recovery model in the scenario. */
function scopePlaceIds(places: Place[], scope: Scope, customPlaceIds: string[]): string[] {
  switch (scope) {
    case 'cut-off':
      return places.filter((p) => p.access === 'none').map((p) => p.id)
    case 'longer-or-cut-off':
      return places.filter((p) => p.access === 'none' || p.access === 'longer').map((p) => p.id)
    case 'all':
      return places.map((p) => p.id)
    case 'custom': {
      const known = new Set(places.map((p) => p.id))
      return customPlaceIds.filter((id) => known.has(id))
    }
  }
}

/**
 * One need against one resource. coveragePct is floored, so a balance with any gap never reads
 * 100 %. With no need there is no coverage to show: null, and the status says so.
 */
function balance(need: number, available: number): Balance {
  const gap = Math.max(0, need - available)
  let status: Balance['status']
  if (need === 0) status = 'no-demand'
  else if (gap === 0) status = 'covered'
  else if (available === 0) status = 'uncovered'
  else status = 'partial'
  return {
    need,
    available,
    gap,
    surplus: Math.max(0, available - need),
    coveragePct: need > 0 ? Math.min(100, Math.floor((available / need) * 100)) : null,
    status,
  }
}

/**
 * Days the water lasts within the horizon: stock drawn down by daily need minus daily
 * deliveries. One decimal, floored. null when nobody needs water.
 */
function waterDaysCovered(
  dailyNeed: number,
  stock: number,
  deliveryPerDay: number,
  days: number,
): number | null {
  if (dailyNeed === 0) return null
  if (deliveryPerDay >= dailyNeed) return days
  const lasts = stock / (dailyNeed - deliveryPerDay)
  return Math.min(days, Math.floor(lasts * 10) / 10)
}

export function compute(state: HelpState, places: Place[]): HelpResult {
  const s = sanitize(state)
  const ids = scopePlaceIds(places, s.scope, s.customPlaceIds)
  const inScope = places.filter((p) => ids.includes(p.id))
  const residentsInScope = inScope.reduce((sum, p) => sum + p.residents, 0)
  const cutOff = inScope.filter((p) => p.access === 'none')

  const affected = Math.round((residentsInScope * s.affectedPct) / 100)

  const shelterNeed = Math.ceil((affected * s.shelterPct) / 100)
  const shelterAvailable =
    s.placesPublicBuildings + s.placesTouristAccommodation + s.placesNeighbourTowns

  const waterDaily = affected * s.waterLitresPerPersonDay
  const waterNeed = waterDaily * s.days
  const waterAvailable = s.waterStockLitres + s.waterDeliveryLitresPerDay * s.days

  const supportNeed = Math.ceil((affected * s.supportPct) / 100)

  const shelter = balance(shelterNeed, shelterAvailable)
  const water: WaterBalance = {
    ...balance(waterNeed, waterAvailable),
    dailyNeed: waterDaily,
    daysCovered: waterDaysCovered(
      waterDaily,
      s.waterStockLitres,
      s.waterDeliveryLitresPerDay,
      s.days,
    ),
    days: s.days,
  }
  const support = balance(supportNeed, s.supportCapacity)

  const gaps = [shelter, water, support].filter((b) => b.gap > 0).length

  return {
    state: s,
    placeIds: ids,
    placesInScope: inScope.length,
    residentsInScope,
    cutOffPlaces: cutOff.length,
    cutOffResidents: cutOff.reduce((sum, p) => sum + p.residents, 0),
    affected,
    shelter,
    water,
    support,
    gaps,
  }
}

/** Change of each headline number between two results, for the "since last step" line. */
export function delta(before: HelpResult | null, after: HelpResult): HelpDelta | null {
  if (!before) return null
  return {
    affected: after.affected - before.affected,
    shelterGap: after.shelter.gap - before.shelter.gap,
    shelterNeed: after.shelter.need - before.shelter.need,
    waterGap: after.water.gap - before.water.gap,
    waterNeed: after.water.need - before.water.need,
    supportGap: after.support.gap - before.support.gap,
    supportNeed: after.support.need - before.support.need,
  }
}
