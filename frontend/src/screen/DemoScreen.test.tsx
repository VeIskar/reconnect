import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import type { DemoData } from '../data/contract.ts'
import { parseBasemap, parseScenario } from '../data/parse.ts'
import { initialDemoState, type DemoState } from '../state/demoState.ts'
import { specBasemap, specScenario } from '../testing/specExample.ts'
import { DemoScreen } from './DemoScreen.tsx'
import { FailedScreen } from './StatusScreens.tsx'

function specData(change: (scenario: ReturnType<typeof parseScenario>) => void = () => {}): DemoData {
  const scenario = parseScenario(specScenario())
  change(scenario)
  return { scenario, basemap: parseBasemap(specBasemap()) }
}

const LAYER_ON: DemoState = { ...initialDemoState, layerOn: true }

function screen(startAt: DemoState, data: DemoData = specData()): string {
  return renderToStaticMarkup(<DemoScreen data={data} startAt={startAt} />)
}

function textOf(markup: string): string {
  return markup
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The text of the element carrying a test id, or null when the screen has none. */
function byTestId(html: string, testId: string): string | null {
  const match = html.match(new RegExp(`<(\\w+)[^>]*data-testid="${testId}"[^>]*>(.*?)</\\1>`, 's'))
  return match === null ? null : textOf(match[2])
}

/** The accessible name of the layer switch: its text without the parts hidden from it. */
function switchName(html: string): string {
  const [, attributes, content] = html.match(/<button([^>]*role="switch"[^>]*)>(.*?)<\/button>/s) ?? []
  expect(attributes).toBeDefined()
  return textOf(content.replace(/<span[^>]*aria-hidden="true"[^>]*>.*?<\/span>/gs, ' '))
}

/** The scenario of the SPEC example with two more destroyed sections, listed out of order. */
function threeSections(): DemoData {
  return specData((scenario) => {
    const [first] = scenario.sections
    scenario.sections = [
      {
        ...first,
        id: 's-02',
        rank: 3,
        name: 'Ladek-Zdroj, road to Orlowiec',
        place_ids: [],
        if_rebuilt: { residents_shorter_drive: 150, minutes_saved_mean: 13, residents_access_restored: 0 },
      },
      first,
      {
        ...first,
        id: 's-03',
        rank: 2,
        name: 'Radochow, access road from the Klodzko road',
        grade: 'Destroyed',
        length_m: 260,
        source_id: 'ems-aoi18-gra',
        place_ids: [],
        if_rebuilt: { residents_shorter_drive: 420, minutes_saved_mean: 10, residents_access_restored: 0 },
      },
    ]
  })
}

function picked(sectionId: string): DemoState {
  return { ...LAYER_ON, pickedSectionId: sectionId }
}

function evidenceOf(sectionId: string): DemoState {
  return { ...picked(sectionId), evidenceOpen: true }
}

/** The label and value pairs of the evidence card, or null when the card is not on screen. */
function evidenceFacts(html: string): Record<string, string> | null {
  const card = html.match(/<dialog[^>]*data-testid="evidence-card"[^>]*>(.*?)<\/dialog>/s)
  if (card === null) return null
  const pairs = card[1].matchAll(/<dt[^>]*>(.*?)<\/dt>\s*<dd[^>]*>(.*?)<\/dd>/gs)
  return Object.fromEntries([...pairs].map((pair) => [textOf(pair[1]), textOf(pair[2])]))
}

/** The markup of each item of the list named by the "Destroyed road sections" heading. */
function sectionItems(html: string): string[] {
  const list = html.match(/<ol[^>]*aria-labelledby="sections-heading"[^>]*>(.*?)<\/ol>/s)
  return list === null ? [] : [...list[1].matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map((item) => item[1])
}

function headings(html: string, level: 1 | 2): string[] {
  const pattern = new RegExp(`<h${level}[^>]*>(.*?)</h${level}>`, 'gs')
  return [...html.matchAll(pattern)].map((match) => match[1].replace(/<[^>]+>/g, ' ').trim())
}

test('the one h1 of the screen is the title of the scenario', () => {
  const html = renderToStaticMarkup(<DemoScreen data={specData()} />)

  expect(headings(html, 1)).toEqual(['Flood, Klodzko valley, September 2024'])
})

test('the masthead names the target and the Copernicus activation', () => {
  const html = renderToStaticMarkup(<DemoScreen data={specData()} />)

  expect(html).toContain('Road access to District hospital, Klodzko')
  expect(html).toContain('Copernicus EMS activation EMSR756')
})

test('a fixture is marked as sample data inside the heading', () => {
  const data = specData((scenario) => {
    scenario.scenario.title = 'Flood, Klodzko valley, September 2024 (sample data)'
  })

  const html = renderToStaticMarkup(<DemoScreen data={data} />)

  expect(headings(html, 1)).toHaveLength(1)
  expect(headings(html, 1)[0]).toMatch(/^Flood, Klodzko valley, September 2024\s+Sample data$/)
})

test('real files carry no sample mark', () => {
  const html = renderToStaticMarkup(<DemoScreen data={specData()} />)

  expect(html).not.toMatch(/sample data/i)
})

test('the screen stays out of sight until the map has drawn', () => {
  const html = renderToStaticMarkup(<DemoScreen data={specData()} />)

  expect(html).toContain('data-settled="false"')
  expect(html).toContain('Loading the scenario')
})

test('a failed load says what failed and offers to try again', () => {
  const html = renderToStaticMarkup(
    <FailedScreen reason="GET /api/scenario answered 500" onRetry={() => {}} />,
  )

  expect(headings(html, 1)).toEqual(['The scenario did not load'])
  expect(html).toContain('GET /api/scenario answered 500')
  expect(html).toMatch(/<button[^>]*>Try again<\/button>/)
})

test('the layer control is a switch named "Copernicus damage layer", off at first', () => {
  const html = screen(initialDemoState)

  expect(switchName(html)).toBe('Copernicus damage layer')
  expect(html).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="false"/)
})

test('with the layer off the screen shows no summary number and no damage legend', () => {
  const html = screen(initialDemoState)

  expect(byTestId(html, 'summary-residents-longer-drive')).toBeNull()
  expect(byTestId(html, 'summary-extra-minutes')).toBeNull()
  expect(byTestId(html, 'summary-residents-no-road-access')).toBeNull()
  expect(html).not.toMatch(/no observation/i)
  expect(html).not.toContain('Destroyed')
})

test('with the layer on the three numbers are the summary of the scenario file', () => {
  const html = screen(LAYER_ON)

  expect(html).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="true"/)
  expect(byTestId(html, 'summary-residents-longer-drive')).toBe('2,140')
  expect(byTestId(html, 'summary-extra-minutes')).toBe('14 min')
  expect(byTestId(html, 'summary-residents-no-road-access')).toBe('310')
})

test('both resident numbers are labelled as estimated residents', () => {
  const html = screen(LAYER_ON)
  const labels = [...html.matchAll(/<dt[^>]*>(.*?)<\/dt>/gs)].map((match) => textOf(match[1]))

  expect(labels.filter((label) => label.includes('residents'))).toEqual([
    'estimated residents with a longer drive',
    'estimated residents with no road access',
  ])
})

test('with the layer on the legend explains the four kinds of road the layer draws', () => {
  const html = screen(LAYER_ON)

  for (const entry of [
    'Destroyed: closed',
    'Damaged: open',
    'Possibly damaged: open',
    'No observation: assumed open',
  ]) {
    expect(html).toContain(entry)
  }
})

test('no state of the screen calls a road passable', () => {
  expect(screen(initialDemoState)).not.toMatch(/passable/i)
  expect(screen(LAYER_ON)).not.toMatch(/passable/i)
})

test('a fixture says that nothing on the screen comes from a satellite', () => {
  const fixture = specData((scenario) => {
    scenario.scenario.title = 'Flood, Klodzko valley, September 2024 (sample data)'
  })

  expect(textOf(screen(initialDemoState, fixture))).toContain('None of it comes from a satellite or a survey')
  expect(textOf(screen(initialDemoState))).not.toContain('None of it comes from a satellite or a survey')
})

test('with the layer off the list of destroyed sections is empty', () => {
  expect(sectionItems(screen(initialDemoState, threeSections()))).toEqual([])
})

test('the list is named "Destroyed road sections" and holds every section in rank order', () => {
  const html = screen(LAYER_ON, threeSections())

  expect(html).toMatch(/<h2 id="sections-heading"[^>]*>Destroyed road sections\s*<\/h2>/)
  expect(sectionItems(html).map((item) => textOf(item).replace(/ \d+ min shorter.*$/, ''))).toEqual([
    '1 Stronie Slaskie, road to Stara Morawa',
    '2 Radochow, access road from the Klodzko road',
    '3 Ladek-Zdroj, road to Orlowiec',
  ])
})

test('every list item holds one button, not pressed until its section is picked', () => {
  const items = sectionItems(screen(LAYER_ON, threeSections()))

  expect(items).toHaveLength(3)
  for (const item of items) {
    expect(item.match(/<button[\s>]/g)).toHaveLength(1)
    expect(item).toMatch(/^<button[^>]*aria-pressed="false"/)
  }
})

test('a section that restores road access says for how many estimated residents', () => {
  const [restoring, other] = sectionItems(screen(LAYER_ON, threeSections())).map(textOf)

  expect(restoring).toContain('Road access restored for 60 estimated residents')
  expect(restoring).toContain('14 min shorter for 620 estimated residents')
  expect(other).toContain('10 min shorter for 420 estimated residents')
  expect(other).not.toMatch(/road access/i)
})

test('nothing picked: no rebuild numbers on screen', () => {
  const html = screen(LAYER_ON, threeSections())

  expect(byTestId(html, 'rebuilt-residents-shorter-drive')).toBeNull()
  expect(byTestId(html, 'rebuilt-minutes-saved')).toBeNull()
  expect(byTestId(html, 'rebuilt-residents-access-restored')).toBeNull()
})

test('the picked section shows the three numbers of its if_rebuilt', () => {
  const html = screen(picked('s-01'), threeSections())

  expect(byTestId(html, 'rebuilt-residents-shorter-drive')).toBe('620')
  expect(byTestId(html, 'rebuilt-minutes-saved')).toBe('14 min')
  expect(byTestId(html, 'rebuilt-residents-access-restored')).toBe('60')
})

test('the numbers follow the pick, and a zero is shown as 0', () => {
  const html = screen(picked('s-03'), threeSections())

  expect(byTestId(html, 'rebuilt-residents-shorter-drive')).toBe('420')
  expect(byTestId(html, 'rebuilt-minutes-saved')).toBe('10 min')
  expect(byTestId(html, 'rebuilt-residents-access-restored')).toBe('0')
})

test('only the button of the picked section is pressed', () => {
  const items = sectionItems(screen(picked('s-03'), threeSections()))

  expect(items.map((item) => item.match(/aria-pressed="(true|false)"/)?.[1])).toEqual([
    'false',
    'true',
    'false',
  ])
})

test('the rebuild numbers are called a model and the resident ones estimated', () => {
  const html = screen(picked('s-01'), threeSections())
  const panel = textOf(html.match(/<section[^>]*aria-labelledby="rebuild-heading"[^>]*>(.*?)<\/section>/s)?.[1] ?? '')

  expect(panel).toContain('If section 1 is rebuilt')
  expect(panel).toContain('estimated residents with a shorter drive')
  expect(panel).toContain('estimated residents with road access restored')
  expect(panel).toMatch(/^.*Modelled from the road network and a population grid/)
})

test('"Show evidence" is offered only for a picked section', () => {
  const showEvidence = /<button[^>]*>Show evidence<\/button>/

  expect(screen(LAYER_ON, threeSections())).not.toMatch(showEvidence)
  expect(screen(picked('s-01'), threeSections())).toMatch(showEvidence)
})

test('the evidence card is on screen only after it has been asked for', () => {
  expect(evidenceFacts(screen(picked('s-03'), threeSections()))).toBeNull()
  expect(evidenceFacts(screen(evidenceOf('s-03'), threeSections()))).not.toBeNull()
})

// Section s-03 points at the second source of the SPEC example, so a card that showed the
// first source, or the source of another section, would fail here.
test('the card shows the source that the picked section names, and its grade', () => {
  expect(evidenceFacts(screen(evidenceOf('s-03'), threeSections()))).toEqual({
    Provider: 'Copernicus Emergency Management Service',
    Activation: 'EMSR756',
    Area: 'AOI18 Ladek Zdroj',
    Product: 'Grading',
    Sensor: 'GeoEye-1',
    Acquired: '2024-09-25 09:59 as listed by EMS',
    'Damage grade': 'Destroyed',
    Length: '260 m',
  })
})

test('the card is a dialog named after the section it is about', () => {
  const html = screen(evidenceOf('s-03'), threeSections())

  expect(html).toMatch(/<dialog[^>]*aria-labelledby="evidence-heading"/)
  expect(html).toMatch(/<h2 id="evidence-heading"[^>]*>Evidence for section 2<\/h2>/)
  expect(byTestId(html, 'evidence-card')).toContain('Radochow, access road from the Klodzko road')
})

test('the card carries the attribution line of the source as written', () => {
  expect(byTestId(screen(evidenceOf('s-03'), threeSections()), 'evidence-card')).toContain(
    'Copernicus Emergency Management Service (© 2024 European Union), [EMSR756] Ladek Zdroj: Grading',
  )
})

test('the card names the road and the population sources', () => {
  const card = byTestId(screen(evidenceOf('s-01'), threeSections()), 'evidence-card')

  expect(card).toContain('© OpenStreetMap contributors')
  expect(card).toContain('GHS-POP R2023A')
  expect(card).toContain('residents are estimated')
})

test('the card says how a road without an assessment is treated', () => {
  expect(byTestId(screen(evidenceOf('s-01'), threeSections()), 'evidence-card')).toContain(
    'Roads without an assessment are counted as open and marked "no observation" on the map.',
  )
})

test('the card of a fixture says that the section was written by hand', () => {
  const fixture = threeSections()
  fixture.scenario.scenario.title = 'Flood, Klodzko valley, September 2024 (sample data)'

  expect(byTestId(screen(evidenceOf('s-01'), fixture), 'evidence-card')).toContain(
    'Sample data. The Copernicus product is real. This road section is written by hand.',
  )
  expect(byTestId(screen(evidenceOf('s-01'), threeSections()), 'evidence-card')).not.toMatch(/sample/i)
})

test('with the card open the screen still never says passable', () => {
  expect(screen(evidenceOf('s-01'), threeSections())).not.toMatch(/passable/i)
})

function fixtureOfThree(): DemoData {
  const fixture = threeSections()
  fixture.scenario.scenario.title = 'Flood, Klodzko valley, September 2024 (sample data)'
  return fixture
}

function sampleTags(html: string): number {
  return html.match(/class="sample-tag"/g)?.length ?? 0
}

// One on the summary, one on the list, one on the rebuild panel, one in the evidence card.
test('a fixture marks every block of numbers and the map itself as sample', () => {
  expect(sampleTags(screen(LAYER_ON, fixtureOfThree()))).toBe(2)
  expect(sampleTags(screen(picked('s-01'), fixtureOfThree()))).toBe(3)
  expect(sampleTags(screen(evidenceOf('s-01'), fixtureOfThree()))).toBe(4)
  expect(screen(initialDemoState, fixtureOfThree())).toContain('Sample data, written by hand')
})

test('real files carry no sample mark on any block or on the map', () => {
  const html = screen(evidenceOf('s-01'), threeSections())

  expect(sampleTags(html)).toBe(0)
  expect(html).not.toContain('map-sample-mark')
})

test('the caption of the layer says when the layer itself is written by hand', () => {
  const product = 'Copernicus EMS EMSR756, GeoEye-1, 2024-09-25'

  expect(textOf(screen(LAYER_ON, fixtureOfThree()))).toContain(
    `Sample layer, written by hand. The real one: ${product}`,
  )
  expect(textOf(screen(LAYER_ON, threeSections()))).toContain(`Graded road damage: ${product}`)
})

// In the list, a section with fewer residents can stand above one with more.
test('the list states the rule of its ranking', () => {
  expect(textOf(screen(LAYER_ON, threeSections()))).toContain(
    'Order: residents × minutes saved, plus 60 min for each resident whose road access is restored.',
  )
})

test('the legend explains the place marks of the layer, and the ring once a section is picked', () => {
  const layerOn = screen(LAYER_ON, threeSections())
  const sectionPicked = screen(picked('s-01'), threeSections())

  expect(screen(initialDemoState, threeSections())).not.toContain('Place with a longer drive')
  expect(layerOn).toContain('Place with a longer drive')
  expect(layerOn).toContain('Place with no road access')
  expect(layerOn).not.toContain('Place behind the picked section')
  expect(sectionPicked).toContain('Place behind the picked section')
})

test('the card keeps what Copernicus published apart from what is said about the section', () => {
  const card = byTestId(screen(evidenceOf('s-01'), threeSections()), 'evidence-card') ?? ''
  const at = (text: string) => card.indexOf(text)

  expect(at('Copernicus product')).toBeGreaterThanOrEqual(0)
  expect(at('Copernicus product')).toBeLessThan(at('Provider'))
  expect(at('Acquired')).toBeLessThan(at('This section'))
  expect(at('This section')).toBeLessThan(at('Damage grade'))
})

// The fixture borrows the name of a real activation; its masthead must not claim to show it.
test('the masthead of a fixture says it is modelled on the activation, not that it shows it', () => {
  const html = textOf(screen(initialDemoState, fixtureOfThree()))

  expect(html).toContain('modelled on Copernicus EMS EMSR756')
  expect(html).not.toContain('Copernicus EMS activation EMSR756')
})
