import type { HelpNumberKey } from './types.ts'

/** Slider bounds, verbatim from public/planner/src/model.js (a parity test keeps them equal). */
export const LIMITS: Readonly<Record<HelpNumberKey, { min: number; max: number; step: number }>> = {
  affectedPct: { min: 0, max: 100, step: 1 },
  shelterPct: { min: 0, max: 100, step: 1 },
  days: { min: 1, max: 30, step: 1 },
  waterLitresPerPersonDay: { min: 1, max: 30, step: 1 },
  supportPct: { min: 0, max: 50, step: 1 },
  waterStockLitres: { min: 0, max: 1000000, step: 5000 },
  waterDeliveryLitresPerDay: { min: 0, max: 200000, step: 1000 },
  supportCapacity: { min: 0, max: 2000, step: 10 },
  placesPublicBuildings: { min: 0, max: 2000, step: 10 },
  placesTouristAccommodation: { min: 0, max: 2000, step: 10 },
  placesNeighbourTowns: { min: 0, max: 3000, step: 10 },
}
