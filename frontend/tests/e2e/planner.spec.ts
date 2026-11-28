import { expect, test, type Page } from '@playwright/test'

// The civil support planner is a static copy in public/planner/ (DECISIONS.md, Event: web): a
// concept preview that does demo arithmetic on values the user sets (SPEC, exception of
// 2026-11-28). It must work from its own files alone, so any request outside the origin fails.

const PLANNER = '/planner/index.html'

const gap = (page: Page, key: string) => page.locator(`.balance[data-key="${key}"] .balance__big`)

test('planner: reached by URL, no request leaves the origin, no console error', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL ?? 'http://invalid').origin
  const outside: string[] = []
  const errors: string[] = []
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (new URL(url).origin === origin) return route.continue()
    outside.push(url)
    return route.abort()
  })
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto(PLANNER)
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Civil support planner')
  await expect(page.getByRole('link', { name: 'Back to ReConnect' })).toHaveAttribute(
    'href',
    '../index.html',
  )

  expect(outside).toEqual([])
  expect(errors).toEqual([])
})

test('planner: baseline support gap 22; valley-wide gaps 219, 193,055 L and 360', async ({
  page,
}) => {
  await page.goto(PLANNER)
  await expect(gap(page, 'support')).toHaveText('22')

  await page.getByRole('button', { name: 'Valley-wide flood' }).click()
  await expect(gap(page, 'shelter')).toHaveText('219')
  await expect(gap(page, 'water')).toHaveText('193,055 L')
  await expect(gap(page, 'support')).toHaveText('360')
})

test('planner: the way back opens the start page of the product', async ({ page }) => {
  await page.goto(PLANNER)
  await page.getByRole('link', { name: 'Back to ReConnect' }).click()
  await expect(page).toHaveURL(/\/index\.html$/)
  await expect(page.locator('h1')).toHaveCount(1)
})
