import type {
  Access,
  Basemap,
  IfRebuilt,
  LineGeometry,
  Place,
  RepairPlan,
  RepairPlans,
  Scenario,
  Section,
  SectionGeometry,
  Source,
  Summary,
  Target,
  UnobservedRoad,
  Warning,
} from './contract.ts'

/** A document from the API that does not have the shape of SPEC.md "Field contract". */
export class ContractError extends Error {
  constructor(path: string, expected: string) {
    super(`${path}: expected ${expected}`)
    this.name = 'ContractError'
  }
}

type Fields = Record<string, unknown>

function record(value: unknown, path: string): Fields {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ContractError(path, 'an object')
  }
  return value as Fields
}

function text(fields: Fields, key: string, path: string): string {
  const value = fields[key]
  if (typeof value !== 'string' || value === '') {
    throw new ContractError(`${path}.${key}`, 'a non-empty string')
  }
  return value
}

function number(fields: Fields, key: string, path: string): number {
  const value = fields[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ContractError(`${path}.${key}`, 'a number')
  }
  return value
}

function list<Item>(
  fields: Fields,
  key: string,
  path: string,
  parseItem: (value: unknown, path: string) => Item,
): Item[] {
  const value = fields[key]
  if (!Array.isArray(value)) {
    throw new ContractError(`${path}.${key}`, 'an array')
  }
  return value.map((item, index) => parseItem(item, `${path}.${key}[${index}]`))
}

function isLine(coordinates: unknown): boolean {
  return (
    Array.isArray(coordinates) &&
    coordinates.length >= 2 &&
    coordinates.every(
      (point) =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1]),
    )
  )
}

function line(fields: Fields, path: string): LineGeometry {
  const geometry = record(fields.geometry, `${path}.geometry`)
  if (geometry.type !== 'LineString' || !isLine(geometry.coordinates)) {
    throw new ContractError(`${path}.geometry`, 'a LineString of at least two [lon, lat] points')
  }
  return geometry as LineGeometry
}

function sectionGeometry(fields: Fields, path: string): SectionGeometry {
  const geometry = record(fields.geometry, `${path}.geometry`)
  if (geometry.type !== 'MultiLineString') return line(fields, path)
  const parts = geometry.coordinates
  if (!Array.isArray(parts) || parts.length === 0 || !parts.every(isLine)) {
    throw new ContractError(
      `${path}.geometry`,
      'a MultiLineString whose every part has at least two [lon, lat] points',
    )
  }
  return geometry as SectionGeometry
}

function source(value: unknown, path: string): Source {
  const fields = record(value, path)
  return {
    id: text(fields, 'id', path),
    provider: text(fields, 'provider', path),
    activation: text(fields, 'activation', path),
    area: text(fields, 'area', path),
    product: text(fields, 'product', path),
    sensor: text(fields, 'sensor', path),
    acquired: text(fields, 'acquired', path),
    attribution: text(fields, 'attribution', path),
  }
}

const ACCESS: readonly Access[] = ['unchanged', 'longer', 'none']

function place(value: unknown, path: string): Place {
  const fields = record(value, path)
  const access = fields.access as Access
  if (!ACCESS.includes(access)) {
    throw new ContractError(`${path}.access`, '"unchanged", "longer" or "none"')
  }
  return {
    id: text(fields, 'id', path),
    name: text(fields, 'name', path),
    residents: number(fields, 'residents', path),
    lon: number(fields, 'lon', path),
    lat: number(fields, 'lat', path),
    minutes_before: number(fields, 'minutes_before', path),
    minutes_after: fields.minutes_after === null ? null : number(fields, 'minutes_after', path),
    access,
  }
}

function ifRebuilt(value: unknown, path: string): IfRebuilt {
  const fields = record(value, path)
  return {
    residents_shorter_drive: number(fields, 'residents_shorter_drive', path),
    minutes_saved_mean: number(fields, 'minutes_saved_mean', path),
    residents_access_restored: number(fields, 'residents_access_restored', path),
  }
}

function section(value: unknown, path: string): Section {
  const fields = record(value, path)
  return {
    id: text(fields, 'id', path),
    rank: number(fields, 'rank', path),
    name: text(fields, 'name', path),
    grade: text(fields, 'grade', path),
    length_m: number(fields, 'length_m', path),
    source_id: text(fields, 'source_id', path),
    place_ids: list(fields, 'place_ids', path, (id, idPath) => {
      if (typeof id !== 'string') throw new ContractError(idPath, 'a place id')
      return id
    }),
    if_rebuilt: ifRebuilt(fields.if_rebuilt, `${path}.if_rebuilt`),
    geometry: sectionGeometry(fields, path),
  }
}

function warning(value: unknown, path: string): Warning {
  const fields = record(value, path)
  return {
    id: text(fields, 'id', path),
    grade: text(fields, 'grade', path),
    source_id: text(fields, 'source_id', path),
    geometry: line(fields, path),
  }
}

function unobservedRoad(value: unknown, path: string): UnobservedRoad {
  const fields = record(value, path)
  return {
    id: text(fields, 'id', path),
    name: text(fields, 'name', path),
    label: text(fields, 'label', path),
    geometry: line(fields, path),
  }
}

function idList(fields: Fields, key: string, path: string): string[] {
  const value = fields[key]
  if (!Array.isArray(value) || !value.every((id) => typeof id === 'string' && id !== '')) {
    throw new ContractError(`${path}.${key}`, 'an array of ids')
  }
  return value as string[]
}

function repairPlan(value: unknown, path: string): RepairPlan {
  const fields = record(value, path)
  return {
    repairs: number(fields, 'repairs', path),
    section_ids: idList(fields, 'section_ids', path),
    length_m: number(fields, 'length_m', path),
    place_ids: idList(fields, 'place_ids', path),
    effect: ifRebuilt(fields.effect, `${path}.effect`),
  }
}

function repairPlans(value: unknown, path: string): RepairPlans {
  const fields = record(value, path)
  const all = record(fields.all_sections, `${path}.all_sections`)
  return {
    all_sections: {
      repairs: number(all, 'repairs', `${path}.all_sections`),
      length_m: number(all, 'length_m', `${path}.all_sections`),
      effect: ifRebuilt(all.effect, `${path}.all_sections.effect`),
    },
    plans: list(fields, 'plans', path, repairPlan),
  }
}

function summary(value: unknown, path: string): Summary {
  const fields = record(value, path)
  return {
    residents_longer_drive: number(fields, 'residents_longer_drive', path),
    extra_minutes_mean: number(fields, 'extra_minutes_mean', path),
    residents_no_road_access: number(fields, 'residents_no_road_access', path),
  }
}

function target(value: unknown, path: string): Target {
  const fields = record(value, path)
  return {
    id: text(fields, 'id', path),
    name: text(fields, 'name', path),
    lon: number(fields, 'lon', path),
    lat: number(fields, 'lat', path),
  }
}

/**
 * Checks the answer of GET /api/scenario against the Field contract, so a file that drifted
 * fails once at load with the path of the field, not in the middle of the demo flow.
 */
export function parseScenario(value: unknown): Scenario {
  const root = record(value, 'scenario document')
  const header = record(root.scenario, 'scenario')
  const parsed: Scenario = {
    scenario: { id: text(header, 'id', 'scenario'), title: text(header, 'title', 'scenario') },
    target: target(root.target, 'target'),
    sources: list(root, 'sources', 'scenario document', source),
    summary: summary(root.summary, 'summary'),
    places: list(root, 'places', 'scenario document', place),
    sections: list(root, 'sections', 'scenario document', section),
    warnings: list(root, 'warnings', 'scenario document', warning),
    unobserved: list(root, 'unobserved', 'scenario document', unobservedRoad),
  }
  if (root.repair_plans !== undefined) {
    parsed.repair_plans = repairPlans(root.repair_plans, 'scenario document.repair_plans')
    const sectionIds = new Set(parsed.sections.map((entry) => entry.id))
    const placeIdsOfFile = new Set(parsed.places.map((entry) => entry.id))
    parsed.repair_plans.plans.forEach((plan, index) => {
      const path = `scenario document.repair_plans.plans[${index}]`
      const unknownSection = plan.section_ids.find((id) => !sectionIds.has(id))
      if (unknownSection !== undefined) {
        throw new ContractError(`${path}.section_ids`, `ids listed in sections, not "${unknownSection}"`)
      }
      const unknownPlace = plan.place_ids.find((id) => !placeIdsOfFile.has(id))
      if (unknownPlace !== undefined) {
        throw new ContractError(`${path}.place_ids`, `ids listed in places, not "${unknownPlace}"`)
      }
    })
  }

  const sourceIds = new Set(parsed.sources.map((entry) => entry.id))
  const placeIds = new Set(parsed.places.map((entry) => entry.id))
  parsed.sections.forEach((entry, index) => {
    const path = `scenario document.sections[${index}]`
    if (!sourceIds.has(entry.source_id)) {
      throw new ContractError(`${path}.source_id`, `an id listed in sources, not "${entry.source_id}"`)
    }
    const unknownPlace = entry.place_ids.find((id) => !placeIds.has(id))
    if (unknownPlace !== undefined) {
      throw new ContractError(`${path}.place_ids`, `ids listed in places, not "${unknownPlace}"`)
    }
  })
  return parsed
}

/** Checks the answer of GET /api/basemap far enough to hand it to the map as a source. */
export function parseBasemap(value: unknown): Basemap {
  const root = record(value, 'basemap document')
  if (root.type !== 'FeatureCollection' || !Array.isArray(root.features)) {
    throw new ContractError('basemap document', 'a GeoJSON FeatureCollection')
  }
  return root as Basemap
}
