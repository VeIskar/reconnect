import { expect, test } from 'vitest'
import type { PlaceNeed } from '../help/types.ts'
import { helpLabel, helpPoints } from './helpLayer.ts'

function need(overrides: Partial<PlaceNeed> = {}): PlaceNeed {
  return {
    placeId: 'bielice',
    name: 'Bielice',
    residents: 70,
    access: 'none',
    lon: 16.95,
    lat: 50.3,
    waterLitresPerDay: 1050,
    ...overrides,
  }
}

test('a place in help mode is labelled with its estimated residents and water per day, calculated', () => {
  expect(helpLabel(need())).toEqual({
    name: 'Bielice',
    detail: '70 estimated residents · 1,050 L water/day, calculated',
  })
})

test('a place with no water need says so instead of 0 L', () => {
  expect(helpLabel(need({ waterLitresPerDay: 0 }))).toEqual({
    name: 'Bielice',
    detail: '70 estimated residents · no water need in these assumptions',
  })
})

test('the litres are whole numbers, grouped the English way', () => {
  expect(
    helpLabel(need({ name: 'Nowy Gieraltow', residents: 340, waterLitresPerDay: 5099.6 })).detail,
  ).toBe('340 estimated residents · 5,100 L water/day, calculated')
})

test('one resident is one estimated resident', () => {
  expect(helpLabel(need({ residents: 1, waterLitresPerDay: 15 })).detail).toBe(
    '1 estimated resident · 15 L water/day, calculated',
  )
})

test('the camera holds the help places and the hospital, and nothing when the scope is empty', () => {
  const places = [need(), need({ placeId: 'nowy', lon: 16.9, lat: 50.35 })]
  const hospital: [number, number] = [16.66, 50.43]
  expect(helpPoints({ places }, hospital)).toEqual([
    [16.95, 50.3],
    [16.9, 50.35],
    [16.66, 50.43],
  ])
  expect(helpPoints({ places: [] }, hospital)).toEqual([])
})
