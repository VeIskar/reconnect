// The documents of SPEC.md "Field contract" and "API contract", as the browser reads them.

export type LonLat = [lon: number, lat: number]

export type LineGeometry = {
  type: 'LineString'
  coordinates: LonLat[]
}

export type MultiLineGeometry = {
  type: 'MultiLineString'
  coordinates: LonLat[][]
}

/**
 * A destroyed section is a run of touching Destroyed segments (SPEC "Data contract"); where the
 * run branches it cannot be one line, so the real file writes it as a MultiLineString.
 */
export type SectionGeometry = LineGeometry | MultiLineGeometry

export type Source = {
  id: string
  provider: string
  activation: string
  area: string
  product: string
  sensor: string
  /** As given by the EMS product list, for example "2024-09-25T09:59:00"; no time zone. */
  acquired: string
  attribution: string
}

export type Access = 'unchanged' | 'longer' | 'none'

export type Place = {
  id: string
  name: string
  /** Estimated residents from the population grid, rounded to 10. */
  residents: number
  lon: number
  lat: number
  minutes_before: number
  /** Null when no route is left after the flood (`access` is "none"). */
  minutes_after: number | null
  access: Access
}

export type IfRebuilt = {
  residents_shorter_drive: number
  minutes_saved_mean: number
  residents_access_restored: number
}

export type Section = {
  id: string
  rank: number
  name: string
  grade: string
  length_m: number
  source_id: string
  place_ids: string[]
  if_rebuilt: IfRebuilt
  geometry: SectionGeometry
}

export type Warning = {
  id: string
  grade: string
  source_id: string
  geometry: LineGeometry
}

export type UnobservedRoad = {
  id: string
  name: string
  label: string
  geometry: LineGeometry
}

export type Summary = {
  residents_longer_drive: number
  extra_minutes_mean: number
  residents_no_road_access: number
}

export type Target = {
  id: string
  name: string
  lon: number
  lat: number
}

/** "With k repairs, which sections together give the most" (SPEC.md "Data contract"). */
export type RepairPlan = {
  repairs: number
  section_ids: string[]
  length_m: number
  place_ids: string[]
  effect: IfRebuilt
}

export type RepairPlans = {
  /** Every destroyed section reopened. */
  all_sections: { repairs: number; length_m: number; effect: IfRebuilt }
  /** k = 1, 2, … up to the first k whose effect equals reopening every section. */
  plans: RepairPlan[]
}

export type Scenario = {
  scenario: { id: string; title: string }
  target: Target
  sources: Source[]
  summary: Summary
  places: Place[]
  sections: Section[]
  warnings: Warning[]
  unobserved: UnobservedRoad[]
  /** Absent in files written before the repair plans; the screen then shows no plan control. */
  repair_plans?: RepairPlans
}

export type BasemapFeature = {
  type: 'Feature'
  properties: { road_class?: string | null; name?: string | null } | null
  geometry:
    | LineGeometry
    | { type: 'MultiLineString'; coordinates: LonLat[][] }
    | null
}

export type Basemap = {
  type: 'FeatureCollection'
  features: BasemapFeature[]
}

export type DemoData = {
  scenario: Scenario
  basemap: Basemap
}
