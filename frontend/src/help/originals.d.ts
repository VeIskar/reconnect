// Types of the static planner's UMD files (public/planner/src/model.js, guidance.js). Only the
// parity tests load them, the app never does. Vitest runs them as CommonJS (the API is the
// default export); a plain ES module or a browser script sets the global instead. A script file
// (no top-level import), so the declarations below are global.

declare module '*/public/planner/src/model.js' {
  const api: PlannerModelApi | undefined
  export default api
}
declare module '*/public/planner/src/guidance.js' {
  const api: PlannerGuidanceApi | undefined
  export default api
}

type PlannerOriginalChannel = import('./types.ts').RatedChannel & {
  needs: { mobile?: true; internet?: true; power?: true; site?: true; roads?: 'vehicle' | 'foot' }
  source?: string
  reachesSupport?: true
  order: number
}

type PlannerModelApi = {
  LIMITS: Readonly<
    Record<import('./types.ts').HelpNumberKey, { min: number; max: number; step: number }>
  >
  sanitize(state: unknown): import('./types.ts').HelpState
  presetState(name: string): import('./types.ts').HelpState
  compute(
    state: import('./types.ts').HelpState,
    places: import('../data/contract.ts').Place[],
  ): import('./types.ts').HelpResult
  delta(
    before: import('./types.ts').HelpResult | null,
    after: import('./types.ts').HelpResult,
  ): import('./types.ts').HelpDelta | null
}

type PlannerGuidanceApi = {
  DEFAULT_CONDITIONS: import('./types.ts').Conditions
  rankChannels(
    conditions: import('./types.ts').Conditions,
    context: { placesInScope: number; cutOffPlaces: number; supportNeed: number; hasSite: boolean },
  ): PlannerOriginalChannel[]
}

declare var PlannerModel: PlannerModelApi | undefined
declare var PlannerGuidance: PlannerGuidanceApi | undefined
