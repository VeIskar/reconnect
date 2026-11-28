import type { Place, Scenario, Section, Source } from '../data/contract.ts'

/** One destroyed section with the entries of the scenario it points at. */
export type SectionView = {
  section: Section
  source: Source
  places: Place[]
}

/**
 * The destroyed sections in `rank` order, as the file numbers them. The browser computes no
 * score: the order is the data area's (SPEC.md "Data contract").
 */
export function sectionViews(scenario: Scenario): SectionView[] {
  const sources = new Map(scenario.sources.map((source) => [source.id, source]))
  const places = new Map(scenario.places.map((place) => [place.id, place]))

  return scenario.sections
    .toSorted((a, b) => a.rank - b.rank)
    .map((section) => {
      const source = sources.get(section.source_id)
      if (source === undefined) {
        throw new Error(`section ${section.id} names the unknown source ${section.source_id}`)
      }
      return {
        section,
        source,
        places: section.place_ids.flatMap((id) => places.get(id) ?? []),
      }
    })
}

const SAMPLE_SUFFIX = /\(sample data\)\s*$/i

/**
 * The hand-written fixture marks itself in the only field it can: its title ends with
 * "(sample data)" (tasks/T-01). The files of the data pipeline carry no such suffix (T-11).
 */
export function isSampleData(scenario: Scenario): boolean {
  return SAMPLE_SUFFIX.test(scenario.scenario.title)
}

/** The scenario title without the sample marker, which the screen shows as its own badge. */
export function titleWithoutSampleMark(scenario: Scenario): string {
  return scenario.scenario.title.replace(SAMPLE_SUFFIX, '').trim()
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

/** What observed the damage, for the line that names Copernicus next to the numbers. */
export function observation(scenario: Scenario): {
  providers: string[]
  activations: string[]
  sensors: string[]
  dates: string[]
} {
  return {
    providers: unique(scenario.sources.map((source) => source.provider)),
    activations: unique(scenario.sources.map((source) => source.activation)),
    sensors: unique(scenario.sources.map((source) => source.sensor)),
    dates: unique(scenario.sources.map((source) => source.acquired.slice(0, 10))),
  }
}
