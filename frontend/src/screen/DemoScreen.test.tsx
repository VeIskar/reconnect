import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import type { DemoData } from '../data/contract.ts'
import { parseBasemap, parseScenario } from '../data/parse.ts'
import { initialDemoState, type DemoState } from '../state/demoState.ts'
import { specBasemap, specScenario } from '../testing/specExample.ts'
import { planChoices, planView, type PlanChoice } from '../view/plans.ts'
import { sectionViews } from '../view/sections.ts'
import { AnswerBar } from './AnswerBar.tsx'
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
  return [...html.matchAll(pattern)].map((match) =>
    match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  )
}

test('the one h1 of the screen is the title of the scenario', () => {
  const html = renderToStaticMarkup(<DemoScreen data={specData()} />)

  expect(headings(html, 1)).toEqual(['Flood, Klodzko valley, September 2024'])
})

/** The text of the masthead: title, subtitle and, for a fixture, its one disclosure line. */
function mastheadOf(html: string): string {
  return textOf(html.match(/<header[^>]*class="masthead"[^>]*>(.*?)<\/header>/s)?.[1] ?? '')
}

/** The markup of the band across the top of the map, named by its h2. */
function answerBarOf(html: string): string {
  return html.match(/<section[^>]*aria-labelledby="answer-heading"[^>]*>(.*?)<\/section>/s)?.[1] ?? ''
}

/** The markup of the panel on the right. */
function panelOf(html: string): string {
  return html.match(/<aside[^>]*aria-label="Damage and repair order"[^>]*>(.*?)<\/aside>/s)?.[1] ?? ''
}

function switchCount(html: string): number {
  return html.match(/role="switch"/g)?.length ?? 0
}

type TabPanel = { hidden: boolean; markup: string }

/**
 * The tabpanels of the panel on the right, by id. The panel holds nothing but its tabpanels,
 * side by side; an inactive one is still in the markup, with the `hidden` attribute.
 */
function tabpanelsOf(html: string): Record<string, TabPanel> {
  const chunks = panelOf(html).split(/(?=<div role="tabpanel")/)
  for (const chunk of chunks) expect(chunk).toMatch(/^<div role="tabpanel"/)
  return Object.fromEntries(
    chunks.map((chunk) => {
      const [, attributes, inner] = chunk.match(/^<div([^>]*)>(.*)<\/div>$/s) ?? []
      expect(attributes).toBeDefined()
      const id = attributes.match(/\sid="([^"]+)"/)?.[1] ?? ''
      return [id, { hidden: /\shidden(=""|\s|$)/.test(attributes), markup: inner }]
    }),
  )
}

function tabpanel(html: string, id: 'panel-damage' | 'panel-plan' | 'panel-help' | 'panel-sources'): TabPanel {
  const panel = tabpanelsOf(html)[id]
  expect(panel, `tabpanel ${id}`).toBeDefined()
  return panel
}

/** The tabs under the masthead: label (without the hidden number), selected, controlled panel. */
function tabsOf(html: string): { label: string; selected: boolean; controls: string }[] {
  const list = html.match(/<div[^>]*role="tablist"[^>]*>(.*?)<\/div>/s)?.[1] ?? ''
  return [...list.matchAll(/<button([^>]*role="tab"[^>]*)>(.*?)<\/button>/gs)].map(([, attributes, content]) => ({
    label: textOf(content.replace(/<span[^>]*aria-hidden="true"[^>]*>.*?<\/span>/gs, ' ')),
    selected: /aria-selected="true"/.test(attributes),
    controls: attributes.match(/aria-controls="([^"]+)"/)?.[1] ?? '',
  }))
}

/** The SPEC example with one repair plan: section s-01 alone gives as much as rebuilding all. */
function withRepairPlan(): DemoData {
  return specData((scenario) => {
    const first = scenario.sections.find((section) => section.id === 's-01')
    if (first === undefined) throw new Error('the SPEC example has no section s-01')
    scenario.repair_plans = {
      all_sections: { repairs: 1, length_m: first.length_m, effect: { ...first.if_rebuilt } },
      plans: [
        {
          repairs: 1,
          section_ids: ['s-01'],
          length_m: first.length_m,
          place_ids: [...first.place_ids],
          effect: { ...first.if_rebuilt },
        },
      ],
    }
  })
}

test('the masthead stays short; the activation is named with the sources', () => {
  const html = renderToStaticMarkup(<DemoScreen data={specData()} />)

  expect(mastheadOf(html)).toContain('Flood, Klodzko valley, September 2024')
  expect(mastheadOf(html)).not.toContain('EMSR756')
  expect(textOf(html)).toContain('Graded road damage: Copernicus EMS EMSR756, GeoEye-1, 2024-09-25.')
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
  expect(html).not.toContain('sample-badge')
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

// Before the layer the switch sits with the question above the map; once on, it moves to
// the top of the damage tab of the panel. Never two of them, never none.
test('there is exactly one layer switch in every state: in the band while off, atop the damage tab while on', () => {
  const off = screen(initialDemoState, threeSections())
  expect(switchCount(off)).toBe(1)
  expect(answerBarOf(off)).toContain('role="switch"')
  expect(panelOf(off)).not.toContain('role="switch"')

  for (const state of [LAYER_ON, picked('s-01'), evidenceOf('s-01')]) {
    const html = screen(state, threeSections())
    expect(switchCount(html)).toBe(1)
    expect(switchName(html)).toBe('Copernicus damage layer')
    expect(answerBarOf(html)).not.toContain('role="switch"')
    const damage = tabpanel(html, 'panel-damage')
    expect(damage.hidden).toBe(false)
    expect(damage.markup).toMatch(/^<button[^>]*role="switch"[^>]*aria-checked="true"/)
  }
})

test('with the layer off the band asks the question and the damage tab says what the switch does', () => {
  const html = screen(initialDemoState, threeSections())
  const damage = tabpanel(html, 'panel-damage')

  expect(textOf(answerBarOf(html))).toContain('After the flood, which road do you rebuild first?')
  expect(damage.hidden).toBe(false)
  expect(textOf(damage.markup)).toBe(
    'Switch on the Copernicus damage layer above the map to rank the roads the flood destroyed.',
  )
})

test('the tabs open on "The damage"; "Repair plan" is offered only when the file has repair plans', () => {
  for (const state of [initialDemoState, LAYER_ON]) {
    const html = screen(state, threeSections())
    const tabs = tabsOf(html)
    expect(tabs.map(({ label, selected }) => [label, selected])).toEqual([
      ['The damage', true],
      ['Help for cut-off villages', false],
      ['Sources and method', false],
    ])
    expect(tabs.map((tab) => tab.controls)).toEqual(['panel-damage', 'panel-help', 'panel-sources'])
    expect(Object.keys(tabpanelsOf(html))).toEqual(['panel-damage', 'panel-help', 'panel-sources'])
    expect(tabpanel(html, 'panel-damage').hidden).toBe(false)
    expect(tabpanel(html, 'panel-help').hidden).toBe(true)
    expect(tabpanel(html, 'panel-sources').hidden).toBe(true)
  }

  for (const state of [initialDemoState, LAYER_ON]) {
    const html = screen(state, withRepairPlan())
    const tabs = tabsOf(html)
    expect(tabs.map(({ label, selected }) => [label, selected])).toEqual([
      ['The damage', true],
      ['Repair plan', false],
      ['Help for cut-off villages', false],
      ['Sources and method', false],
    ])
    expect(tabs.map((tab) => tab.controls)).toEqual(['panel-damage', 'panel-plan', 'panel-help', 'panel-sources'])
    expect(tabpanel(html, 'panel-damage').hidden).toBe(false)
    expect(tabpanel(html, 'panel-plan').hidden).toBe(true)
    expect(tabpanel(html, 'panel-sources').hidden).toBe(true)
  }
})

test('with the layer on and nothing picked the band names the top section and offers the rebuild', () => {
  const band = answerBarOf(screen(LAYER_ON, threeSections()))

  expect(headings(band, 2)).toEqual(['Rebuild Stronie Slaskie first'])
  expect(textOf(band)).toContain('60 estimated residents regain a modelled road to District hospital, Klodzko.')
  expect(band).toMatch(/<button[^>]*>Simulate the rebuild<\/button>/)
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
    'estimated residents with no modelled road access',
    'estimated residents with a longer modelled drive',
  ])
})

test('the summary numbers are the strong words of two lines, each named by its label', () => {
  const html = screen(LAYER_ON)
  const lines = [...html.matchAll(/<dt[^>]*>(.*?)<\/dt>\s*<dd[^>]*>(.*?)<\/dd>/gs)].map((pair) => ({
    label: textOf(pair[1]),
    testIds: [...pair[2].matchAll(/<strong[^>]*data-testid="([^"]+)"/g)].map((match) => match[1]),
  }))

  expect(lines).toEqual([
    { label: 'estimated residents with no modelled road access', testIds: ['summary-residents-no-road-access'] },
    {
      label: 'estimated residents with a longer modelled drive',
      testIds: ['summary-residents-longer-drive', 'summary-extra-minutes'],
    },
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

test('a fixture says its sections are written by hand, modelled on satellite mapping', () => {
  const fixture = specData((scenario) => {
    scenario.scenario.title = 'Flood, Klodzko valley, September 2024 (sample data)'
  })

  const disclosure = 'Road sections and numbers written by hand, modelled on Copernicus satellite damage mapping.'

  expect(mastheadOf(screen(initialDemoState, fixture))).toContain(disclosure)
  expect(textOf(screen(initialDemoState))).not.toContain(disclosure)
})

test('with the layer off the list of destroyed sections is empty', () => {
  expect(sectionItems(screen(initialDemoState, threeSections()))).toEqual([])
})

test('the list is named "Destroyed road sections" and holds every section in rank order', () => {
  const html = screen(LAYER_ON, threeSections())

  expect(html).toMatch(/<h2 id="sections-heading"[^>]*>Destroyed road sections\s*<\/h2>/)
  expect(sectionItems(html).map((item) => textOf(item).replace(/ ,/g, ',').replace(/ (Modelled road access|Modelled drive).*$/, ''))).toEqual([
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

  expect(restoring).toContain('Modelled road access restored for 60 estimated residents')
  expect(restoring).toContain('Modelled drive 14 min shorter for 620 estimated residents')
  expect(other).toContain('Modelled drive 10 min shorter for 420 estimated residents')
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

test('the rebuild numbers are called a simulation and the resident ones estimated', () => {
  const band = answerBarOf(screen(picked('s-01'), threeSections()))
  const text = textOf(band)

  expect(headings(band, 2)).toEqual(['If section 1 is rebuilt Stronie Slaskie'])
  for (const testId of [
    'rebuilt-residents-access-restored',
    'rebuilt-residents-shorter-drive',
    'rebuilt-minutes-saved',
  ]) {
    expect(band).toMatch(new RegExp(`<strong[^>]*data-testid="${testId}"`))
  }
  expect(text).toContain('60 estimated residents regain a modelled road to the hospital · 620 estimated residents: modelled drive 14 min shorter')
  expect(text).toContain(
    'Simulated: modelled from the road network and a population grid, every other destroyed section stays closed.',
  )
})

test('a picked section can be shown after the flood or rebuilt, rebuilt first', () => {
  const band = answerBarOf(screen(picked('s-01'), threeSections()))
  const group = band.match(/<div[^>]*role="group"[^>]*aria-label="Show the road network"[^>]*>(.*?)<\/div>/s)?.[1] ?? ''
  const options = [...group.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>(.*?)<\/button>/gs)].map(
    (match) => [textOf(match[2]), match[1]],
  )

  expect(options).toEqual([
    ['After the flood', 'false'],
    ['Rebuilt', 'true'],
  ])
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

test('the card of a section that does nothing alone names no rank, as the list and the map do', () => {
  const data = threeSections()
  data.scenario.sections[2].if_rebuilt = { residents_shorter_drive: 0, minutes_saved_mean: 0, residents_access_restored: 0 }
  const html = screen(evidenceOf('s-03'), data)

  expect(html).toMatch(/<h2 id="evidence-heading"[^>]*>Evidence for this section<\/h2>/)
  expect(html).not.toContain('evidence__rank')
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

// Testers stopped trusting a screen that said "sample" on every block: a fixture is marked
// once, explicitly, in the masthead, and the evidence card says which part is hand-written.
test('a fixture is marked once, explicitly, and the evidence card says the section is hand-written', () => {
  for (const state of [initialDemoState, LAYER_ON, picked('s-01')]) {
    const html = screen(state, fixtureOfThree())
    expect(textOf(html).match(/sample data/gi)).toHaveLength(1)
    expect(headings(html, 1)).toEqual(['Flood, Klodzko valley, September 2024 Sample data'])
    expect(mastheadOf(html)).toContain(
      'Road sections and numbers written by hand, modelled on Copernicus satellite damage mapping.',
    )
    expect(html).not.toContain('sample-tag')
  }
  expect(byTestId(screen(evidenceOf('s-01'), fixtureOfThree()), 'evidence-card')).toContain(
    'Sample data. The Copernicus product is real. This road section is written by hand.',
  )
})

test('real files carry no sample mark in any state', () => {
  for (const state of [initialDemoState, LAYER_ON, picked('s-01'), evidenceOf('s-01')]) {
    const html = screen(state, threeSections())
    expect(html).not.toMatch(/sample data/i)
    expect(textOf(html)).not.toMatch(/sample/i)
    expect(html).not.toContain('sample-badge')
    expect(html).not.toContain('sample-note')
  }
})

test('the caption of the layer says when the layer itself is written by hand', () => {
  const product = 'Copernicus EMS EMSR756, GeoEye-1, 2024-09-25'

  expect(textOf(screen(LAYER_ON, fixtureOfThree()))).toContain(
    `Sample layer, written by hand. The real one: ${product}`,
  )
  expect(textOf(screen(LAYER_ON, threeSections()))).toContain(`Graded road damage: ${product}`)
})

// In the list, a section with fewer residents can stand above one with more: the sources tab
// (always in the DOM, hidden until its tab is picked) holds the map key and states why.
test('the map key states the rule of the ranking', () => {
  for (const state of [initialDemoState, LAYER_ON]) {
    const html = screen(state, threeSections())
    const sources = tabpanel(html, 'panel-sources')
    expect(sources.markup).toMatch(/^<div[^>]*class="sources-panel"/)
    expect(headings(sources.markup, 2)).toEqual(['Map key', 'Sources and method'])
    expect(textOf(sources.markup)).toContain(
      'Order: residents × minutes saved, plus 60 min for each resident whose road access is restored.',
    )
    expect(textOf(sources.markup)).toContain(
      'Roads from OpenStreetMap, residents estimated from the GHSL population grid.',
    )
    expect(html).not.toMatch(/<details[^>]*class="map-key"/)
  }

  const damageModel = 'Destroyed roads are closed. Damaged and Possibly damaged roads are routed as open.'
  expect(textOf(tabpanel(screen(LAYER_ON, threeSections()), 'panel-sources').markup)).toContain(damageModel)
  expect(textOf(tabpanel(screen(initialDemoState, threeSections()), 'panel-sources').markup)).not.toContain(
    damageModel,
  )
})

test('the legend explains the place marks of the layer, and the ring once a section is picked', () => {
  const layerOn = screen(LAYER_ON, threeSections())
  const sectionPicked = screen(picked('s-01'), threeSections())

  expect(screen(initialDemoState, threeSections())).not.toContain('Place with a longer drive')
  expect(layerOn).toContain('Place with a longer drive')
  expect(layerOn).toContain('Place with no road access')
  expect(layerOn).toContain('Place whose road is back once rebuilt (simulated)')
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

test('the card opens with a plain sentence and folds the facts and sources into its details', () => {
  const html = screen(evidenceOf('s-01'), threeSections())
  const card = html.match(/<dialog[^>]*data-testid="evidence-card"[^>]*>(.*?)<\/dialog>/s)?.[1] ?? ''
  const details = card.match(/<details[^>]*>(.*?)<\/details>/s)?.[1] ?? ''
  const outside = card.replace(/<details[^>]*>.*?<\/details>/s, '')

  // textOf puts a space where the <strong> around the grade closes.
  expect(textOf(outside)).toMatch(
    /The EU's satellite emergency mapping service graded this road destroyed ?, from a GeoEye-1 image of 25 September 2024\./,
  )
  expect(textOf(outside)).toContain('Copernicus EMS EMSR756 · GeoEye-1 · 25 Sept 2024')
  expect(details).toMatch(/^\s*<summary[^>]*>Technical details and sources<\/summary>/)
  for (const text of ['Copernicus product', 'Provider', 'Acquired', 'This section', 'Damage grade', '© OpenStreetMap contributors', 'GHS-POP R2023A']) {
    expect(textOf(details)).toContain(text)
  }
  expect(textOf(outside)).toContain('"no observation"')
  expect(details).not.toMatch(/no observation/i)
})

// The fixture borrows the name of a real activation; its masthead must not claim to show it,
// and its map key names the activation only as the real layer the sample stands in for.
test('a fixture never claims to show the activation it is modelled on', () => {
  const html = screen(LAYER_ON, fixtureOfThree())

  expect(mastheadOf(html)).not.toContain('EMSR756')
  expect(textOf(html)).toContain('The real one: Copernicus EMS EMSR756')
  expect(textOf(html)).not.toContain('Graded road damage')
})

/** "AA", "AB", …: a name part with no digit in it, so a rank number cannot hide in a name. */
function letters(n: number): string {
  return String.fromCharCode(65 + Math.floor(n / 26), 65 + (n % 26))
}

/**
 * Shaped like the real file: 38 destroyed sections, only the first changes anything alone,
 * 410 estimated residents cut off, and three repair plans of 52, 397 and 449 of 4,818 m. The
 * plan of two rebuilds sections ranked 11 and 14, which help only together.
 */
function likeTheRealFile(): DemoData {
  return specData((scenario) => {
    const [first] = scenario.sections
    const none = { residents_shorter_drive: 0, minutes_saved_mean: 0, residents_access_restored: 0 }
    const together = { residents_shorter_drive: 0, minutes_saved_mean: 0, residents_access_restored: 410 }
    const alone = { residents_shorter_drive: 140, minutes_saved_mean: 3, residents_access_restored: 0 }
    const all = { residents_shorter_drive: 140, minutes_saved_mean: 3, residents_access_restored: 410 }
    scenario.summary.residents_no_road_access = 410
    scenario.sections = [
      { ...first, length_m: 52, place_ids: ['p-017'], if_rebuilt: alone },
      ...Array.from({ length: 37 }, (_, at) => {
        const rank = at + 2
        return {
          ...first,
          id: `s-${String(rank).padStart(2, '0')}`,
          rank,
          name: `Hamlet ${letters(rank)}, local road`,
          length_m: rank === 11 ? 180 : rank === 14 ? 217 : 100,
          place_ids: [],
          if_rebuilt: none,
        }
      }),
    ]
    scenario.repair_plans = {
      all_sections: { repairs: 38, length_m: 4818, effect: all },
      plans: [
        { repairs: 1, section_ids: ['s-01'], length_m: 52, place_ids: ['p-017'], effect: alone },
        { repairs: 2, section_ids: ['s-11', 's-14'], length_m: 397, place_ids: ['p-021'], effect: together },
        { repairs: 3, section_ids: ['s-01', 's-11', 's-14'], length_m: 449, place_ids: ['p-017', 'p-021'], effect: all },
      ],
    }
  })
}

/** The band across the map on the repair-plan tab, with the given plan on its switch. */
function planBand(data: DemoData, choice: PlanChoice): string {
  const { scenario } = data
  const plan = planView(scenario, choice)
  if (plan === null) throw new Error(`the file has no plan ${String(choice)}`)
  const ignore = () => {}
  return renderToStaticMarkup(
    <AnswerBar
      scenario={scenario}
      sections={sectionViews(scenario)}
      demo={LAYER_ON}
      picked={undefined}
      mode="rebuilt"
      onToggleLayer={ignore}
      onPick={ignore}
      onModeChange={ignore}
      onShowEvidence={ignore}
      plan={plan}
      planChoices={planChoices(scenario)}
      onPlanChange={ignore}
      view="plan"
    />,
  )
}

test('plan headlines say what each plan gives', () => {
  const data = likeTheRealFile()

  expect(headings(planBand(data, 1), 2)).toEqual(['One repair: 140 estimated residents drive 3 min less'])
  expect(headings(planBand(data, 2), 2)).toEqual(['Two repairs: 410 estimated residents regain a modelled road'])
  expect(headings(planBand(data, 3), 2)).toEqual([
    'Three repairs, 449 of 4,818 m (9%): the effect of rebuilding all 38',
  ])
  expect(textOf(planBand(data, 2))).toContain('410 estimated residents regain a modelled road to the hospital')
  expect(textOf(planBand(data, 1))).toContain('140 estimated residents: modelled drive 3 min shorter')
  for (const choice of [1, 2, 3]) expect(textOf(planBand(data, choice))).not.toMatch(/reconnect|get their road|cut-off residents/)
})

test('the damage band says no section alone gives a modelled road back, or who has none', () => {
  expect(textOf(answerBarOf(screen(LAYER_ON, likeTheRealFile())))).toContain(
    'No section alone gives any of the 410 estimated cut-off residents a modelled road back.',
  )
  const band = textOf(answerBarOf(screen(LAYER_ON, withRepairPlan())))
  expect(band).toContain('310 estimated residents have no modelled road to District hospital, Klodzko.')
  expect(band).not.toMatch(/cut off from|their road back/)
})

/** Three sections that help alone, then s-04 and s-05, which change nothing on their own. */
function withQuietSections(): DemoData {
  const data = threeSections()
  const first = data.scenario.sections.find((section) => section.id === 's-01')
  if (first === undefined) throw new Error('the fixture has no section s-01')
  data.scenario.sections.push(
    ...['Bielice, forest road', 'Kletno, road to the mine'].map((name, at) => ({
      ...first,
      id: `s-0${at + 4}`,
      rank: at + 4,
      name,
      place_ids: [],
      if_rebuilt: { residents_shorter_drive: 0, minutes_saved_mean: 0, residents_access_restored: 0 },
    })),
  )
  return data
}

test('only sections with an effect carry a rank number', () => {
  const html = screen(LAYER_ON, withQuietSections())
  const items = sectionItems(html).map(textOf)

  expect(items).toHaveLength(5)
  expect(items.slice(0, 3).map((item) => item.match(/^\d+/)?.[0])).toEqual(['1', '2', '3'])
  for (const quiet of items.slice(3)) expect(quiet).not.toMatch(/\d/)
  expect(items[0]).toMatch(/road access/i)
  expect(items[0]).toContain('60')
  expect(textOf(html)).not.toContain('Ranked by people helped')
})

test('the plan panel lists its sections without rank numbers', () => {
  const panel = tabpanel(screen(LAYER_ON, likeTheRealFile()), 'panel-plan').markup
  const list = panel.match(/<ol[^>]*class="plan-panel__list"[^>]*>(.*?)<\/ol>/s)?.[1] ?? ''
  const rows = [...list.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map((row) => textOf(row[1]))

  expect(rows).toEqual([
    'Stronie Slaskie road to Stara Morawa 52 m',
    'Hamlet AL local road alone: no effect 180 m',
    'Hamlet AO local road alone: no effect 217 m',
  ])
  expect(panel).not.toContain('plan-panel__rank')
  expect(textOf(panel)).not.toMatch(/cut off/)
  expect(textOf(panel)).toContain('60 estimated residents · no modelled road to the hospital')
})

/** The markup of the "What the flood changed" block. */
function summaryOf(html: string): string {
  return html.match(/<section[^>]*aria-labelledby="summary-heading"[^>]*>(.*?)<\/section>/s)?.[1] ?? ''
}

test('the summary says modelled road and names its source', () => {
  const real = textOf(summaryOf(screen(LAYER_ON)))
  const sample = textOf(summaryOf(screen(LAYER_ON, fixtureOfThree())))

  expect(real).toContain('310 estimated residents with no modelled road to the hospital')
  expect(real).not.toMatch(/cut off/)
  expect(real).toContain('Copernicus EMS EMSR756 · GeoEye-1 · 25 Sept 2024')
  expect(sample).toContain('estimated residents with no modelled road to the hospital')
  expect(sample).not.toContain('Copernicus')
})

test('a picked section with no effect alone is not named by its rank in the band', () => {
  const quiet = (mode: 'rebuilt' | 'after') => {
    const data = withQuietSections()
    const sections = sectionViews(data.scenario)
    const ignore = () => {}
    return renderToStaticMarkup(
      <AnswerBar
        scenario={data.scenario}
        sections={sections}
        demo={picked('s-04')}
        picked={sections.find((view) => view.section.id === 's-04')}
        mode={mode}
        onToggleLayer={ignore}
        onPick={ignore}
        onModeChange={ignore}
        onShowEvidence={ignore}
        plan={null}
        planChoices={[]}
        onPlanChange={ignore}
        view="damage"
      />,
    )
  }

  expect(headings(answerBarOf(screen(picked('s-04'), withQuietSections())), 2)).toEqual([
    'If this section is rebuilt Bielice',
  ])
  expect(headings(quiet('after'), 2)).toEqual(['After the flood, this section is closed Bielice'])
  expect(headings(answerBarOf(screen(picked('s-03'), withQuietSections())), 2)).toEqual([
    'If section 2 is rebuilt Radochow',
  ])
})

test('a picked section that helps only within a plan says what that plan gives, after the flood and rebuilt', () => {
  const data = likeTheRealFile()
  const band = (mode: 'rebuilt' | 'after') => {
    const sections = sectionViews(data.scenario)
    const ignore = () => {}
    return renderToStaticMarkup(
      <AnswerBar
        scenario={data.scenario}
        sections={sections}
        demo={picked('s-14')}
        picked={sections.find((view) => view.section.id === 's-14')}
        mode={mode}
        onToggleLayer={ignore}
        onPick={ignore}
        onModeChange={ignore}
        onShowEvidence={ignore}
        plan={null}
        planChoices={planChoices(data.scenario)}
        onPlanChange={ignore}
        view="damage"
      />,
    )
  }
  const together =
    "On its own it changes nobody's drive; rebuilt with the other repair of the two-repair plan, 410 estimated residents regain a modelled road."

  for (const mode of ['rebuilt', 'after'] as const) {
    const text = textOf(band(mode))
    expect(text).toContain(together)
    expect(text).not.toContain('On its own, rebuilding this section')
    expect(text).not.toContain('If rebuilt:')
  }
  expect(textOf(answerBarOf(screen(picked('s-14'), data)))).toContain(together)
})

test('the together line counts the other repairs and says every effect of the smallest plan', () => {
  const data = likeTheRealFile()
  const plans = data.scenario.repair_plans
  if (plans === undefined) throw new Error('the fixture has no plans')
  plans.plans = plans.plans.filter((plan) => plan.repairs !== 2)

  expect(textOf(answerBarOf(screen(picked('s-14'), data)))).toContain(
    "On its own it changes nobody's drive; rebuilt with the other two repairs of the three-repair plan, 410 estimated residents regain a modelled road and 140 have a modelled drive 3 min shorter.",
  )
})

test('a picked section in no plan with an effect still says it changes nobody\'s drive alone', () => {
  const text = textOf(answerBarOf(screen(picked('s-05'), likeTheRealFile())))

  expect(text).toContain("On its own, rebuilding this section changes nobody's drive to the hospital.")
  expect(text).not.toContain('rebuilt with the other')
})
