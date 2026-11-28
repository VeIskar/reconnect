import type {
  Basemap,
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

/**
 * The source of the picked section alone: one line, or nothing when no section is picked or
 * the damage layer is off. Its own source, so the rebuild can run along it (line metrics).
 */
export function pickedCollection(view: SectionView | undefined): Collection<LineFeature> {
  return lines(view === undefined ? [] : [view.section])
}

/** Where a road name may stand: a point on the road and the angle of the road there. */
export type RoadSpot = {
  at: LonLat
  /** Degrees clockwise on screen, kept upright: between -90 and 90. */
  angle: number
}

/** A road name from the basemap with the spots along its road where it may stand, best first. */
export type RoadLabel = {
  id: string
  name: string
  roadClass: string
  spots: RoadSpot[]
}

// The middle of a straight stretch first, then further towards either end.
const SPOT_SHARES = [0.5, 0.35, 0.65, 0.2, 0.8]
const SPOTS_PER_ROAD = 8

// Web Mercator, the projection of the map: north-south distances stretch with latitude.
function mercatorY(lat: number): number {
  const radians = (lat * Math.PI) / 180
  return (Math.log(Math.tan(Math.PI / 4 + radians / 2)) * 180) / Math.PI
}

/** The on-screen angle of the step from `a` to `b`, turned so the text never reads upside down. */
export function uprightAngle([lonA, latA]: LonLat, [lonB, latB]: LonLat): number {
  const degrees = (Math.atan2(-(mercatorY(latB) - mercatorY(latA)), lonB - lonA) * 180) / Math.PI
  if (degrees > 90) return degrees - 180
  if (degrees <= -90) return degrees + 180
  return degrees
}

/**
 * The names of the roads in `classes`, one label per name, in the order of `classes` and
 * then longest road first, at most `limit`. The spots run along the straight stretches of
 * the road, longest stretch first; the map shows the name at the first spot with room.
 * Every name is the `name` field of the basemap; a road without one gets no label.
 */
export function roadLabels(basemap: Basemap, classes: string[], limit: number): RoadLabel[] {
  type Stretch = { from: LonLat; to: LonLat; length: number }
  type Road = { id: string; name: string; roadClass: string; rank: number; stretches: Stretch[] }
  const roads = new Map<string, Road>()
  basemap.features.forEach((feature, index) => {
    const name = feature.properties?.name?.trim()
    const roadClass = feature.properties?.road_class ?? ''
    const rank = classes.indexOf(roadClass)
    if (!name || rank < 0 || feature.geometry === null) return
    const parts =
      feature.geometry.type === 'LineString'
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates
    const road = roads.get(name) ?? { id: `road-${index}`, name, roadClass, rank, stretches: [] }
    for (const part of parts) {
      for (let step = 1; step < part.length; step += 1) {
        const length = stepLength(part[step - 1], part[step])
        if (length > 0) road.stretches.push({ from: part[step - 1], to: part[step], length })
      }
    }
    roads.set(name, road)
  })
  const total = (road: Road) => road.stretches.reduce((sum, stretch) => sum + stretch.length, 0)
  return [...roads.values()]
    .filter((road) => road.stretches.length > 0)
    .toSorted((a, b) => a.rank - b.rank || total(b) - total(a))
    .slice(0, limit)
    .map(({ id, name, roadClass, stretches }) => {
      const longest = stretches.toSorted((a, b) => b.length - a.length)
      const spots = SPOT_SHARES.flatMap((share) =>
        longest.map(({ from, to }): RoadSpot => ({
          at: [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share],
          angle: uprightAngle(from, to),
        })),
      )
      return { id, name, roadClass, spots: spots.slice(0, SPOTS_PER_ROAD) }
    })
}
