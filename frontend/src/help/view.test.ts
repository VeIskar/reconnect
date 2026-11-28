import { expect, test } from 'vitest'
import fixtureSource from '../../../backend/fixtures/scenario.json?raw'
import scenarioSource from '../../../data/processed/scenario.json?raw'
import { parseScenario } from '../data/parse.ts'
import { areaFacts } from './areaFacts.ts'
import { rankChannels } from './channels.ts'
import { compute, delta, presetState } from './model.ts'
import { findUseCase } from './useCases.ts'
import { helpView, placeNeeds, sessionFor, withAssumptions, withConditions } from './view.ts'

const real = parseScenario(JSON.parse(scenarioSource))
const sample = parseScenario(JSON.parse(fixtureSource))

test('area facts only for the real file', () => {
  const facts = areaFacts(real)
  expect(facts?.couldHost).toEqual([
    { label: 'Schools', count: 5 },
    { label: 'Kindergartens', count: 3 },
    { label: 'Hotels', count: 20 },
    { label: 'Guest houses', count: 62 },
  ])
  expect(facts?.note).toMatch(/capacity unknown/i)
  expect(facts?.note).toContain('not emergency shelters')
  // The fixture carries the same scenario id as the real file: the sample mark decides.
  expect(sample.scenario.id).toBe(real.scenario.id)
  expect(areaFacts(sample)).toBeNull()
  expect(areaFacts({ ...real, scenario: { ...real.scenario, id: 'another-valley' } })).toBeNull()
})

test('needs per place use the same compute on that one place', () => {
  const wot = findUseCase('wot-two-villages').state
  expect(
    placeNeeds(real, wot).map((p) => [p.name, p.residents, p.access, p.waterLitresPerDay]),
  ).toEqual([
    ['Bielice', 70, 'none', 1050],
    ['Nowy Gieraltow', 340, 'none', 5100],
  ])
  const bielice = real.places.find((p) => p.name === 'Bielice')
  expect(placeNeeds(real, wot)[0]).toEqual({
    placeId: bielice?.id,
    name: 'Bielice',
    residents: 70,
    access: 'none',
    lon: bielice?.lon,
    lat: bielice?.lat,
    waterLitresPerDay: 1050,
  })
  expect(placeNeeds(real, { ...wot, scope: 'custom', customPlaceIds: [] })).toEqual([])
})

test('the view puts result, change, channels, places and area together', () => {
  const state = presetState('valley-wide')
  const previous = compute(presetState('cut-off-villages'), real.places)
  const conditions = findUseCase('no-power').conditions
  const view = helpView(real, state, conditions, previous, 'valley-wide')
  const result = compute(state, real.places)
  expect(view.useCase).toBe('valley-wide')
  expect(view.result).toEqual(result)
  expect(view.delta).toEqual(delta(previous, result))
  expect(view.channels).toEqual(
    rankChannels(conditions, {
      placesInScope: result.placesInScope,
      cutOffPlaces: result.cutOffPlaces,
      supportNeed: result.support.need,
      hasSite: true,
    }),
  )
  expect(view.places).toEqual(placeNeeds(real, state))
  expect(view.area).toEqual(areaFacts(real))
  expect(view.sample).toBe(false)
})

test('no place to stay and no delivery: the information point has no confirmed site', () => {
  const state = {
    ...presetState('cut-off-villages'),
    placesPublicBuildings: 0,
    placesTouristAccommodation: 0,
    placesNeighbourTowns: 0,
    waterDeliveryLitresPerDay: 0,
  }
  const view = helpView(real, state, findUseCase('wot-two-villages').conditions, null, null)
  expect(view.delta).toBeNull()
  expect(view.channels.find((c) => c.id === 'info-point')?.reasons).toContain(
    'No confirmed place to stay or water delivery in this scenario.',
  )
})

test('on the sample the tab still works, without the OSM block', () => {
  const view = helpView(
    sample,
    presetState('cut-off-villages'),
    findUseCase('wot-two-villages').conditions,
    null,
    'wot-two-villages',
  )
  expect(view.sample).toBe(true)
  expect(view.area).toBeNull()
  expect(view.places.map((p) => p.name)).toEqual(['Kletno'])
  expect(view.result.residentsInScope).toBe(60)
})

test('an empty custom scope: no places, every card no-demand', () => {
  const state = { ...presetState('cut-off-villages'), scope: 'custom' as const, customPlaceIds: [] }
  const view = helpView(real, state, findUseCase('wot-two-villages').conditions, null, null)
  expect(view.places).toEqual([])
  expect([
    view.result.shelter.status,
    view.result.water.status,
    view.result.support.status,
  ]).toEqual(['no-demand', 'no-demand', 'no-demand'])
})

test('a conditions toggle keeps the assumptions and drops the last change, which it did not make', () => {
  const wot = findUseCase('wot-two-villages')
  const before = compute(wot.state, real.places)
  const now = { ...sessionFor('wot-two-villages'), previous: before }
  const next = withConditions(now, { power: 'out' })

  expect(next).toEqual({
    useCaseId: null,
    lead: 'needs',
    state: wot.state,
    conditions: { ...wot.conditions, power: 'out' },
    previous: null,
  })
})

test('a use case sets which block leads; a toggle or a slider in no-power keeps the channels first', () => {
  expect(sessionFor('wot-two-villages').lead).toBe('needs')
  expect(sessionFor('valley-wide').lead).toBe('needs')
  const noPower = sessionFor('no-power')
  expect(noPower).toEqual({
    useCaseId: 'no-power',
    lead: 'reach',
    state: findUseCase('no-power').state,
    conditions: findUseCase('no-power').conditions,
    previous: null,
  })

  const toggled = withConditions(noPower, { power: 'on' })
  expect(toggled.useCaseId).toBeNull()
  expect(toggled.lead).toBe('reach')

  const before = compute(noPower.state, real.places)
  const moved = withAssumptions(noPower, { days: 3 }, before)
  expect(moved).toEqual({ ...noPower, useCaseId: null, state: { ...noPower.state, days: 3 }, previous: before })
  expect(moved.lead).toBe('reach')
})
