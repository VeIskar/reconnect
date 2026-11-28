import { expect, test } from 'vitest'
import { acquiredAt, whole } from './format.ts'

test('a number is shown whole, with its thousands grouped', () => {
  expect(whole(2140)).toBe('2,140')
  expect(whole(310)).toBe('310')
  expect(whole(0)).toBe('0')
})

// The date has to stay the one in the file: no time zone is known, so none may shift it.
test('the acquisition time is shown to the minute, as the file gives it', () => {
  expect(acquiredAt('2024-09-25T09:59:00')).toBe('2024-09-25 09:59')
  expect(acquiredAt('2024-09-23T23:30:00')).toBe('2024-09-23 23:30')
})
