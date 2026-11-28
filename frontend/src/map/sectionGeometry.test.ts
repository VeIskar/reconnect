import { expect, test } from 'vitest'
import type { LonLat } from '../data/contract.ts'
import { parseScenario } from '../data/parse.ts'
import { specScenario } from '../testing/specExample.ts'
import { sectionViews } from '../view/sections.ts'
import { boundsOf, focusPoints, midpoint } from './mapData.ts'

const shortPart: LonLat[] = [
  [16.9, 50.3],
  [16.9001, 50.3],
]
const longPart: LonLat[] = [
  [16.8, 50.2],
  [16.81, 50.2],
  [16.82, 50.2],
]

function branchingFirstSection() {
  const document = specScenario() as { sections: { geometry: unknown }[] }
  document.sections[0].geometry = { type: 'MultiLineString', coordinates: [shortPart, longPart] }
  return sectionViews(parseScenario(document))[0]
}

test('the bounds of 200,000 points are found without overflowing the call stack', () => {
  const points = Array.from(
    { length: 200_000 },
    (_, index): LonLat => [16 + index / 1_000_000, 50 - index / 1_000_000],
  )

  expect(boundsOf(points)).toEqual([16, 50 - 199_999 / 1_000_000, 16 + 199_999 / 1_000_000, 50])
})

test('the camera on a branching section takes in every part of it, and the hospital', () => {
  const hospital: LonLat = [16.66, 50.43]
  const points = focusPoints(branchingFirstSection(), hospital)

  expect(points).toEqual(expect.arrayContaining([...shortPart, ...longPart, hospital]))
})

test('the badge of a branching section stands half way along its longest part', () => {
  const [lon, lat] = midpoint(branchingFirstSection().section.geometry)

  expect(lat).toBe(50.2)
  expect(lon).toBeCloseTo(16.81, 6)
})
