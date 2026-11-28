import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { HelpBand } from './HelpBand.tsx'
import { HelpTab } from './HelpTab.tsx'
import { LIMITS } from './limits.ts'
import type { Balance, Conditions, HelpLead, HelpNumberKey, HelpState, HelpView, RatedChannel, UseCase } from './types.ts'

const STATE: HelpState = {
  scope: 'cut-off',
  customPlaceIds: [],
  affectedPct: 100,
  shelterPct: 20,
  days: 7,
  waterLitresPerPersonDay: 15,
  supportPct: 10,
  waterStockLitres: 20000,
  waterDeliveryLitresPerDay: 2000,
  supportCapacity: 19,
  placesPublicBuildings: 60,
  placesTouristAccommodation: 0,
  placesNeighbourTowns: 0,
}

const CONDITIONS: Conditions = { power: 'out', mobile: 'down', internet: 'working', phase: 'response' }

const NO_DEMAND: Balance = { need: 0, available: 60, gap: 0, surplus: 60, coveragePct: null, status: 'no-demand' }

const CHANNELS: RatedChannel[] = [
  {
    id: 'door',
    name: 'Door-to-door visits by local responders and volunteers',
    example: 'A visit to each house.',
    kind: 'physical',
    status: 'limited',
    reasons: ['Bielice, Nowy Gieraltow: on foot only.'],
  },
  {
    id: 'radio',
    name: 'Radio broadcast for battery radios',
    example: 'A message on the regional station.',
    kind: 'broadcast',
    status: 'usable',
    reasons: ['Nothing in these conditions stops it.'],
  },
  {
    id: 'sms',
    name: 'Alert text message to phones in the area',
    example: 'A text to every phone.',
    kind: 'digital',
    status: 'not-usable',
    reasons: ['Mobile network down.'],
  },
]

/** The WOT case on two cut-off villages, the numbers written by hand for this test. */
function view(change: (view: HelpView) => void = () => {}): HelpView {
  const made: HelpView = {
    useCase: 'wot-two-villages',
    result: {
      state: STATE,
      placeIds: ['p-bielice', 'p-nowy'],
      placesInScope: 2,
      residentsInScope: 410,
      cutOffPlaces: 2,
      cutOffResidents: 410,
      affected: 410,
      shelter: { need: 82, available: 60, gap: 22, surplus: 0, coveragePct: 73, status: 'partial' },
      water: {
        need: 43050,
        available: 34000,
        gap: 9050,
        surplus: 0,
        coveragePct: 79,
        status: 'partial',
        dailyNeed: 6150,
        daysCovered: 5,
        days: 7,
      },
      support: { need: 41, available: 19, gap: 22, surplus: 0, coveragePct: 46, status: 'partial' },
      gaps: 3,
    },
    delta: null,
    channels: CHANNELS,
    places: [],
    area: null,
    sample: false,
  }
  change(made)
  return made
}

const USE_CASES: UseCase[] = [
  {
    id: 'wot-two-villages',
    label: 'WOT: 2 villages, 7 days',
    sentence: 'A territorial defence unit supplies the two cut-off villages for 7 days.',
    state: STATE,
    conditions: CONDITIONS,
  },
  {
    id: 'no-power',
    label: 'No power, no mobile network',
    sentence: 'With no power and no mobile network, which channels still reach them?',
    state: STATE,
    conditions: CONDITIONS,
  },
  {
    id: 'valley-wide',
    label: 'Valley-wide flood',
    sentence: 'The whole valley is flooded: where can people stay?',
    state: { ...STATE, scope: 'all' },
    conditions: CONDITIONS,
  },
]

function panel(v: HelpView | null, conditions: Conditions = CONDITIONS, lead: HelpLead = 'needs'): string {
  return renderToStaticMarkup(
    <HelpTab view={v} lead={lead} conditions={conditions} onStateChange={() => {}} onConditionsChange={() => {}} />,
  )
}

function band(v: HelpView | null): string {
  return renderToStaticMarkup(<HelpBand view={v} useCases={USE_CASES} onUseCase={() => {}} />)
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

/** The cards of the panel, by their title, as text. */
function cards(html: string): Record<string, string> {
  const found = [...html.matchAll(/<article[^>]*>(.*?)<\/article>/gs)].map((match) => textOf(match[1]))
  return Object.fromEntries(found.map((text) => [['Places to stay', 'Water', 'Support'].find((t) => text.startsWith(t)) ?? text, text]))
}

/**
 * The elements a component returns, with every function component called in place: enough to
 * press a button in a test without a browser. Only for components without hooks.
 */
function elements(node: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(elements)
  if (!isValidElement<Record<string, unknown>>(node)) return []
  if (typeof node.type === 'function') {
    return elements((node.type as (props: unknown) => ReactNode)(node.props))
  }
  return [node, ...elements(node.props.children as ReactNode)]
}

/** The element of a tree that matches, or a failed test that says which was missing. */
function find(
  tree: ReactElement<Record<string, unknown>>[],
  type: string,
  match: (props: Record<string, unknown>) => boolean,
): Record<string, unknown> {
  const found = tree.find((el) => el.type === type && match(el.props))
  if (found === undefined) throw new Error(`no ${type} in the tree`)
  return found.props
}

test('the panel opens with the banner and three cards, one number each', () => {
  const html = panel(view())
  expect(textOf(html)).toContain('Illustrative planning scenario, not an operational forecast')
  const byTitle = cards(html)
  expect(Object.keys(byTitle)).toEqual(['Places to stay', 'Water', 'Support'])
  for (const text of Object.values(byTitle)) expect(text).toContain('calculated from your assumptions')
  expect(byTitle['Places to stay']).toContain('82')
  expect(byTitle['Places to stay']).toContain('short by 22')
  expect(byTitle.Water).toContain('43,050 L')
  expect(byTitle.Water).toContain('short by 9,050 L')
  expect(byTitle.Support).toContain('41')
  expect(byTitle.Support).toContain('short by 22')
})

test('each card says its status in words', () => {
  const byTitle = cards(
    panel(
      view((v) => {
        v.result.shelter = { need: 82, available: 100, gap: 0, surplus: 18, coveragePct: 100, status: 'covered' }
        v.result.support = { need: 41, available: 0, gap: 41, surplus: 0, coveragePct: 0, status: 'uncovered' }
      }),
    ),
  )
  expect(byTitle['Places to stay']).toContain('covered')
  expect(byTitle['Places to stay']).not.toContain('short by')
  expect(byTitle.Support).toContain('nothing available')
})

test('a card with no need says so', () => {
  const byTitle = cards(
    panel(
      view((v) => {
        v.result.shelter = NO_DEMAND
        v.result.water = { ...NO_DEMAND, available: 34000, surplus: 34000, dailyNeed: 0, daysCovered: null, days: 7 }
      }),
    ),
  )
  for (const title of ['Places to stay', 'Water']) {
    expect(byTitle[title]).toContain('no need in these assumptions')
    expect(byTitle[title]).not.toContain('%')
    expect(byTitle[title]).not.toContain('NaN')
  }
})

test('a card shows the change since the last step', () => {
  const byTitle = cards(
    panel(
      view((v) => {
        v.delta = { affected: 0, shelterGap: 5, shelterNeed: 5, waterGap: 0, waterNeed: -700, supportGap: 0, supportNeed: 0 }
      }),
    ),
  )
  expect(byTitle['Places to stay']).toContain('gap +5')
  expect(byTitle.Water).toContain('need −700 L')
  expect(byTitle.Support).not.toContain('last change')
})

test('channels show their status and their reason in words', () => {
  const text = textOf(panel(view()))
  expect(text).toContain('How to reach them')
  for (const channel of CHANNELS) {
    expect(text).toContain(channel.name)
    for (const reason of channel.reasons) expect(text).toContain(reason)
  }
  expect(text).toMatch(/Door-to-door[^]*limited/)
  expect(text).toMatch(/Radio broadcast[^]*usable/)
  expect(text).toMatch(/Alert text message[^]*not usable/)
})

test('the conditions are pressed-state button groups that send their patch', () => {
  const html = panel(view())
  for (const name of ['Power', 'Mobile network', 'Internet']) {
    const id = html.match(new RegExp(`id="([^"]+)"[^>]*>${name}<`))?.[1]
    expect(id, name).toBeDefined()
    expect(html).toContain(`role="group" aria-labelledby="${id}"`)
  }
  expect(html).toMatch(/aria-pressed="true"[^>]*>Out</)
  expect(html).toMatch(/aria-pressed="false"[^>]*>On</)
  expect(html).toMatch(/aria-pressed="true"[^>]*>Down</)

  const sent: Partial<Conditions>[] = []
  const tree = elements(
    HelpTab({
      view: view(),
      lead: 'needs',
      conditions: CONDITIONS,
      onStateChange: () => {},
      onConditionsChange: (patch) => sent.push(patch),
    }),
  )
  ;(find(tree, 'button', (props) => props.children === 'Patchy').onClick as () => void)()
  expect(sent).toEqual([{ mobile: 'patchy' }])
})

test('the drawer is closed and named Change assumptions', () => {
  const html = panel(view())
  const drawer = html.match(/<details([^>]*)>\s*<summary[^>]*>(.*?)<\/summary>(.*?)<\/details>/s)
  expect(drawer).not.toBeNull()
  const [, attributes, summary, body] = drawer ?? []
  expect(attributes).not.toContain('open')
  expect(textOf(summary)).toBe('Change assumptions')

  const units: Record<HelpNumberKey, string> = {
    affectedPct: '%',
    shelterPct: '%',
    days: 'days',
    waterLitresPerPersonDay: 'L/day',
    supportPct: '%',
    waterStockLitres: 'L',
    waterDeliveryLitresPerDay: 'L/day',
    supportCapacity: 'people',
    placesPublicBuildings: 'places',
    placesTouristAccommodation: 'places',
    placesNeighbourTowns: 'places',
  }
  const ranges = [...body.matchAll(/<input[^>]*type="range"[^>]*>/g)].map((match) => match[0])
  expect(ranges).toHaveLength(Object.keys(LIMITS).length)
  for (const [key, limit] of Object.entries(LIMITS) as [HelpNumberKey, (typeof LIMITS)[HelpNumberKey]][]) {
    const input = ranges.find((range) => range.includes(`id="help-${key}"`))
    expect(input, key).toBeDefined()
    expect(input).toContain(`min="${limit.min}"`)
    expect(input).toContain(`max="${limit.max}"`)
    expect(input).toContain(`step="${limit.step}"`)
    expect(input).toContain(`value="${STATE[key]}"`)
    const label = body.match(new RegExp(`<label[^>]*for="help-${key}"[^>]*>(.*?)</label>`, 's'))
    expect(label, `label of ${key}`).not.toBeNull()
    expect(textOf(label?.[1] ?? '')).toContain(units[key])
  }
})

test('a slider sends its key and its number', () => {
  const sent: Partial<HelpState>[] = []
  const tree = elements(
    HelpTab({
      view: view(),
      lead: 'needs',
      conditions: CONDITIONS,
      onStateChange: (patch) => sent.push(patch),
      onConditionsChange: () => {},
    }),
  )
  const days = find(tree, 'input', (props) => props.id === 'help-days')
  ;(days.onChange as (event: { target: { value: string } }) => void)({ target: { value: '12' } })
  ;(find(tree, 'button', (props) => props.children === 'Whole valley').onClick as () => void)()
  expect(sent).toEqual([{ days: 12 }, { scope: 'all' }])
})

test('the band names the cut-off residents and offers the three use cases', () => {
  const html = band(view())
  const text = textOf(html)
  expect(html).toContain('data-map-cover="top"')
  expect(text).toContain('410 estimated residents in 2 places with no modelled road')
  expect(text).toContain(USE_CASES[0].sentence)
  expect(text).not.toContain(USE_CASES[2].sentence)
  const buttons = [...html.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>(.*?)<\/button>/gs)].map(
    ([, pressed, label]) => [textOf(label), pressed],
  )
  expect(buttons).toEqual([
    ['WOT: 2 villages, 7 days', 'true'],
    ['No power, no mobile network', 'false'],
    ['Valley-wide flood', 'false'],
  ])

  const picked: string[] = []
  const tree = elements(HelpBand({ view: view(), useCases: USE_CASES, onUseCase: (id) => picked.push(id) }))
  ;(find(tree, 'button', (props) => props.children === 'Valley-wide flood').onClick as () => void)()
  expect(picked).toEqual(['valley-wide'])
})

test('the band headline follows the scope: everyone in it, then the cut-off part', () => {
  const html = band(
    view((v) => {
      v.useCase = 'valley-wide'
      v.result = { ...v.result, placesInScope: 32, residentsInScope: 15970, cutOffPlaces: 2, cutOffResidents: 410 }
    }),
  )
  const title = textOf(html.match(/<h2[^>]*>(.*?)<\/h2>/s)?.[1] ?? '')
  expect(title).toBe('15,970 estimated residents in 32 places, 410 of them with no modelled road')
  expect(textOf(html)).toContain(USE_CASES[2].sentence)

  // Every place in scope cut off: the cut-off residents are the headline on their own.
  expect(textOf(band(view()).match(/<h2[^>]*>(.*?)<\/h2>/s)?.[1] ?? '')).toBe(
    '410 estimated residents in 2 places with no modelled road',
  )
})

test('the band reads without cut-off places and with no place at all', () => {
  const valley = textOf(
    band(
      view((v) => {
        v.useCase = null
        v.result = { ...v.result, placesInScope: 12, residentsInScope: 9870, cutOffPlaces: 0, cutOffResidents: 0 }
      }),
    ),
  )
  expect(valley).toContain('9,870 estimated residents in 12 places')
  expect(valley).not.toContain('no modelled road')
  expect(valley).toContain('until the road is back')
  for (const useCase of USE_CASES) expect(valley).not.toContain(useCase.sentence)

  const empty = textOf(
    band(
      view((v) => {
        v.useCase = null
        v.result = { ...v.result, placeIds: [], placesInScope: 0, residentsInScope: 0, cutOffPlaces: 0, cutOffResidents: 0 }
      }),
    ),
  )
  expect(empty).toContain('No place in this scope')
  expect(empty).not.toContain('NaN')
})

test('area facts appear only when given', () => {
  expect(textOf(panel(view()))).not.toContain('What exists in the area')
  const text = textOf(
    panel(
      view((v) => {
        v.area = {
          couldHost: [
            { label: 'Schools', count: 9 },
            { label: 'Hotels and guest houses', count: 41 },
          ],
          note: 'Counts of OpenStreetMap, two municipalities. None is an emergency shelter.',
        }
      }),
    ),
  )
  expect(text).toContain('What exists in the area')
  expect(text).toContain('Schools 9')
  expect(text).toContain('Hotels and guest houses 41')
  expect(text).toContain('None is an emergency shelter.')
})

test('sample data adds no second sample mark: the masthead marks the fixture once', () => {
  const html = panel(view((v) => (v.sample = true)))
  expect(textOf(html)).not.toMatch(/sample/i)
  expect(html).not.toContain('sample-note')
  expect(cards(html)).toHaveProperty('Water')
})

test('the panel links nowhere: the help tab is the planner, without a detour to the old page', () => {
  expect(panel(view())).not.toMatch(/<a\s/)
  expect(panel(null)).not.toMatch(/<a\s/)
})

test('what is short comes first: cards with a gap lead, the covered ones follow in their order', () => {
  const titles = (html: string) => Object.keys(cards(html))
  // All three short (the fixture of this file): the usual order.
  expect(titles(panel(view()))).toEqual(['Places to stay', 'Water', 'Support'])
  // Water covered, the other two short.
  const waterCovered = view((v) => {
    v.result.water = { ...v.result.water, gap: 0, status: 'covered' }
  })
  expect(titles(panel(waterCovered))).toEqual(['Places to stay', 'Support', 'Water'])
  // Only water short.
  const onlyWater = view((v) => {
    v.result.shelter = { ...v.result.shelter, gap: 0, status: 'covered' }
    v.result.support = { ...v.result.support, gap: 0, status: 'covered' }
    v.result.water = { ...v.result.water, gap: 1000, status: 'partial' }
  })
  expect(titles(panel(onlyWater))).toEqual(['Water', 'Places to stay', 'Support'])
})

test('without a view the panel keeps the banner and a heading, and the band its question', () => {
  const text = textOf(panel(null))
  expect(text).toContain('Illustrative planning scenario, not an operational forecast')
  expect(panel(null)).toMatch(/<h2/)
  expect(textOf(band(null))).toContain('How do we help the people who are cut off, until the road is back?')
})

test('the session decides which block leads: the reach block or the cards', () => {
  const order = (lead: HelpLead, useCase: HelpView['useCase']) => {
    const html = panel(view((v) => (v.useCase = useCase)), CONDITIONS, lead)
    return [html.indexOf('id="help-reach-heading"'), html.indexOf('id="help-needs-heading"')]
  }
  // A toggle clears the use case; the order stays where the use case put it.
  for (const useCase of ['no-power', null] as const) {
    const [reach, needs] = order('reach', useCase)
    expect(reach, String(useCase)).toBeGreaterThan(-1)
    expect(reach, String(useCase)).toBeLessThan(needs)
  }
  for (const useCase of ['wot-two-villages', 'valley-wide', null] as const) {
    const [reach, needs] = order('needs', useCase)
    expect(needs, String(useCase)).toBeGreaterThan(-1)
    expect(needs, String(useCase)).toBeLessThan(reach)
  }
})

test('every card line with a slider value in it says it is your assumption', () => {
  const byTitle = cards(panel(view()))
  expect(byTitle['Places to stay']).toContain('60 places offered (your assumption)')
  expect(byTitle['Places to stay']).not.toContain('confirmed')
  // The water need is calculated: only the line of the slider values says it is assumed.
  expect(byTitle.Water).toContain('43,050 L needed over 7 days short by')
  expect(byTitle.Water).toContain('Runs out after 5 of 7 days 20,000 L + 2,000 L/day, 7 days (your assumption)')
  expect(byTitle.Water.match(/\(your assumption\)/g)).toHaveLength(1)
  expect(byTitle.Support).toContain('Support teams can help 19 (your assumption)')
})

test('the drawer says estimated residents and modelled drive', () => {
  const text = textOf(panel(view()))
  expect(text).toContain('Estimated residents affected')
  expect(text).toContain('Cut off or longer modelled drive')
  expect(text).not.toMatch(/(?<!Estimated )Residents affected/)
  expect(text).not.toContain('longer drive')
})
