import type {
  DemoData,
  LineGeometry,
  LonLat,
  Scenario,
  UnobservedRoad,
} from '../data/contract.ts'
import type { SectionView } from '../view/sections.ts'

export type Bounds = [west: number, south: number, east: number, north: number]

type Properties = Record<string, string | number>

type LineFeature = { type: 'Feature'; properties: Properties; geometry: LineGeometry }

type PointFeature = {
  type: 'Feature'
  properties: Properties
  geometry: { type: 'Point'; coordinates: LonLat }
}

export type Collection<Feature> = { type: 'FeatureCollection'; features: Feature[] }

export function boundsOf(points: LonLat[]): Bounds {
  const lons = points.map(([lon]) => lon)
  const lats = points.map(([, lat]) => lat)
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)]
}

/** Everything the first screen has to hold: the whole road network, the target, the places. */
export function overviewPoints({ scenario, basemap }: DemoData): LonLat[] {
  const roads = basemap.features.flatMap((feature) => {
    const geometry = feature.geometry
    if (geometry === null) return []
    return geometry.type === 'LineString' ? geometry.coordinates : geometry.coordinates.flat()
  })
  return [
    ...roads,
    [scenario.target.lon, scenario.target.lat],
    ...scenario.places.map((place): LonLat => [place.lon, place.lat]),
  ]
}

/** The picked section and the places behind it. */
export function focusPoints({ section, places }: SectionView): LonLat[] {
  return [...section.geometry.coordinates, ...places.map((place): LonLat => [place.lon, place.lat])]
}

// Degrees of longitude shrink with latitude; without this a line running east-west would
// count as longer than it is and its label would sit off-centre.
function stepLength([lonA, latA]: LonLat, [lonB, latB]: LonLat): number {
  const lonScale = Math.cos((((latA + latB) / 2) * Math.PI) / 180)
  return Math.hypot((lonB - lonA) * lonScale, latB - latA)
}

function pathLength(line: LineGeometry): number {
  return line.coordinates
    .slice(1)
    .reduce((total, point, index) => total + stepLength(line.coordinates[index], point), 0)
}

/** The point half way along the line, where its badge or label goes. */
export function midpoint(line: LineGeometry): LonLat {
  let remaining = pathLength(line) / 2
  for (let index = 1; index < line.coordinates.length; index += 1) {
    const from = line.coordinates[index - 1]
    const to = line.coordinates[index]
    const step = stepLength(from, to)
    if (step > 0 && step >= remaining) {
      const share = remaining / step
      return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
    }
    remaining -= step
  }
  return line.coordinates[0]
}

/**
 * The unobserved roads that get a label on the map: the longest one of each name, longest
 * first. A real file may cut one road into many pieces; a label on each would bury the map.
 */
export function labelledUnobserved(scenario: Scenario, limit: number): UnobservedRoad[] {
  const longestByName = new Map<string, UnobservedRoad>()
  for (const road of scenario.unobserved) {
    const known = longestByName.get(road.name)
    if (known === undefined || pathLength(road.geometry) > pathLength(known.geometry)) {
      longestByName.set(road.name, road)
    }
  }
  return [...longestByName.values()]
    .toSorted((a, b) => pathLength(b.geometry) - pathLength(a.geometry))
    .slice(0, limit)
}

export type DamageCollections = {
  sections: Collection<LineFeature>
  warnings: Collection<LineFeature>
  warningPoints: Collection<PointFeature>
  unobserved: Collection<LineFeature>
}

type Damage = { id: string; grade?: string; geometry: LineGeometry }

function lines(entries: Damage[]): Collection<LineFeature> {
  return {
    type: 'FeatureCollection',
    features: entries.map((entry) => {
      const properties: Properties = { id: entry.id }
      if (entry.grade !== undefined) properties.grade = entry.grade
      return { type: 'Feature', properties, geometry: entry.geometry }
    }),
  }
}

/** The damage of the scenario as map sources. */
export function damageCollections(scenario: Scenario): DamageCollections {
  return {
    sections: lines(scenario.sections),
    warnings: lines(scenario.warnings),
    // A damaged stretch is often a few dozen metres: a line that short is under one pixel on
    // the valley view, so each warning also gets a dot at its middle.
    warningPoints: {
      type: 'FeatureCollection',
      features: scenario.warnings.map((warning) => ({
        type: 'Feature',
        properties: { id: warning.id, grade: warning.grade },
        geometry: { type: 'Point', coordinates: midpoint(warning.geometry) },
      })),
    },
    unobserved: lines(scenario.unobserved),
  }
}
