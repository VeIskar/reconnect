import { expect, test } from 'vitest'
import { initialTab } from './tabs.ts'

test('the address can open a tab; an unknown one or a plan without plans opens the damage', () => {
  expect(initialTab('?tab=help', false)).toBe('help')
  expect(initialTab('?tab=plan', true)).toBe('plan')
  expect(initialTab('?tab=sources', false)).toBe('sources')
  expect(initialTab('?tab=plan', false)).toBe('damage')
  expect(initialTab('', true)).toBe('damage')
  expect(initialTab('?tab=nonsense', true)).toBe('damage')
  expect(initialTab('?pitch', true)).toBe('damage')
})
