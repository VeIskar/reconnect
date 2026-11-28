import { whole } from '../view/format.ts'
import type {
  DemoData,
  IfRebuilt,
  LineGeometry,
  LonLat,
  Place,
  Scenario,
  Section,
  SectionGeometry,
  UnobservedRoad,
} from '../data/contract.ts'
import type { SectionView } from '../view/sections.ts'

export type Bounds = [west: number, south: number, east: number, north: number]

type Properties = Record<string, string | number>

type LineFeature = { type: 'Feature'; properties: Properties; geometry: SectionGeometry }

type PointFeature = {
  type: 'Feature'
  properties: Properties
  geometry: { type: 'Point'; coordinates: LonLat }
}

export type Collection<Feature> = { type: 'FeatureCollection'; features: Feature[] }

// One pass, no spread: Math.min(...points) throws a RangeError past about 125,000 arguments,
// and the real basemap overview already holds about 60,000 points.
export function boundsOf(points: LonLat[]): Bounds {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [lon, lat] of points) {
    if (lon < west) west = lon
    if (lon > east) east = lon
    if (lat < south) south = lat
    if (lat > north) north = lat
  }
  return [west, south, east, north]
}

/**
 * What the first screen frames: where the damage is (the hospital, every place and every
 * destroyed section), not the whole basemap. The roads around are still drawn; on a real
 * file the network runs far beyond the valley, and framing all of it would shrink the story
 * to a corner.
 */
export function overviewPoints({ scenario }: DemoData): LonLat[] {
  return [
    [scenario.target.lon, scenario.target.lat],
    ...scenario.places.map((place): LonLat => [place.lon, place.lat]),
    ...scenario.sections.flatMap((section) => partsOf(section.geometry).flat()),
  ]
}

/**
 * The story sections (every part of a branching one), the places behind them and the
 * hospital they drive to: the view after a pick keeps the "access to where" in sight.
 */
export function storyPoints(
  geometries: SectionGeometry[],
  places: Place[],
  target: LonLat,
): LonLat[] {
  return [
    ...geometries.flatMap((geometry) => partsOf(geometry).flat()),
    ...places.map((place): LonLat => [place.lon, place.lat]),
    target,
  ]
}

/** The picked section, the places behind it and the hospital (see storyPoints). */
export function focusPoints({ section, places }: SectionView, target: LonLat): LonLat[] {
  return storyPoints([section.geometry], places, target)
}

function partsOf(geometry: SectionGeometry): LonLat[][] {
  return geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates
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

/**
 * The point half way along the line, where its badge or label goes; for a branching section,
 * half way along its longest part.
 */
export function midpoint(geometry: SectionGeometry): LonLat {
  const line: LineGeometry =
    geometry.type === 'LineString'
      ? geometry
      : partsOf(geometry)
          .map((coordinates): LineGeometry => ({ type: 'LineString', coordinates }))
          .reduce((longest, part) => (pathLength(part) > pathLength(longest) ? part : longest))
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

type Damage = { id: string; grade?: string; geometry: SectionGeometry }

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

/** A source of these sections: the story, the rebuilt ones, or the one being drawn. */
export function sectionCollection(sections: Section[]): Collection<LineFeature> {
  return lines(sections)
}

/**
 * What the line under a story place says while the story is shown rebuilt: which road it is
 * reached through, and whether a place cut off gets its road back. That is claimed only when
 * the residents of the story's cut-off places add up to the residents the rebuild gives
 * road access back, so each of them is one the simulation reconnects.
 */
export type RebuiltNote = { via: string; roadBack: boolean }

export function rebuiltNote(
  storyPlaces: Place[],
  residentsAccessRestored: number,
  via: string,
): RebuiltNote {
  const cutOff = storyPlaces
    .filter((place) => place.access === 'none')
    .reduce((sum, place) => sum + place.residents, 0)
  return { via, roadBack: cutOff > 0 && cutOff === residentsAccessRestored }
}

/**
 * True when a place cut off has its road back in the state shown: behind the story shown
 * rebuilt, and the numbers say so. Its dot then drops the no-entry disc (valleyMap.css).
 */
export function roadBack(place: Place, rebuilt: RebuiltNote | null): boolean {
  return rebuilt !== null && rebuilt.roadBack && place.access === 'none'
}

/**
 * The one line under a place's name, or null for a place the flood did not touch. Behind
 * the story shown rebuilt (`rebuilt`), a place cut off says it has its road back when the
 * numbers say so (else it stays cut off), any other says the road it is reached through;
 * the numbers of what that gives are on the callout.
 */
export function placeDetail(place: Place, rebuilt: RebuiltNote | null): string | null {
  const residents = `${whole(place.residents)} estimated residents`
  if (roadBack(place, rebuilt)) return `Road back · ${residents}`
  if (rebuilt !== null && place.access !== 'none') return `Reached through ${rebuilt.via}`
  if (place.access === 'none') return `Cut off · ${residents}`
  if (place.access === 'longer' && place.minutes_after !== null) {
    return `${place.minutes_after} min (was ${place.minutes_before}) · ${residents}`
  }
  return null
}

/** True when a rebuild gives something: road access back or a shorter drive. */
export function hasGain(gain: IfRebuilt): boolean {
  return gain.residents_access_restored > 0 || gain.residents_shorter_drive > 0
}

/**
 * The number on a section's sign, or null for a sign with none. A rank says the section helps
 * on its own, so only a section whose rebuild alone gives something carries it, and only
 * outside the story shown (`storyIds`): a picked section or a repair plan is a set to
 * rebuild together, not an order, and its signs show the closure, then the check.
 */
export function sectionBadge(section: Section, storyIds: string[]): number | null {
  if (storyIds.includes(section.id) || !hasGain(section.if_rebuilt)) return null
  return section.rank
}

/**
 * The tag beside the story section's sign, naming it as the list does: the section name up
 * to its first comma ("Stronie Slaskie, junction of ..." gives "Stronie Slaskie").
 */
export function sectionTag(name: string): string {
  const place = name.split(',')[0].trim()
  return place === '' ? 'Road destroyed' : `${place} · road destroyed`
}

/** A box on the page, in CSS pixels. */
export type PageRect = { top: number; bottom: number; left: number; right: number }

/**
 * How far up from its bottom edge the map is covered by any of `covers` (the Present caption
 * band): the deepest reach of a cover that lies across the map. A cover beside or below the
 * map covers none of it.
 */
export function coveredBottom(map: PageRect, covers: PageRect[]): number {
  let covered = 0
  for (const cover of covers) {
    const across = cover.left < map.right && cover.right > map.left
    if (!across || cover.top >= map.bottom || cover.bottom <= map.top) continue
    covered = Math.max(covered, map.bottom - Math.max(cover.top, map.top))
  }
  return covered
}
