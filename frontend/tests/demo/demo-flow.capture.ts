import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const shotsDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../shots')

// A still has to show where a transition ends, not a frame from the middle of it. With
// reduced motion the camera jumps and the fades are instant; two frames later the canvas
// has caught up.
async function settled(page: Page): Promise<void> {
  // Passed as text: this runs in the page, and the test files are checked without DOM types.
  await page.evaluate('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))')
  await page.waitForTimeout(400)
}

async function capture(page: Page, size: string, step: string): Promise<void> {
  await settled(page)
  await page.screenshot({ path: resolve(shotsDir, `demo-${size}-${step}.png`) })

  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(
    violations.map(
      (violation) =>
        `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
    ),
    `axe on ${step}`,
  ).toEqual([])
}

test('the demo flow, one picture per click', async ({ page }, testInfo) => {
  const size = testInfo.project.name
  const complaints: string[] = []
  const requestsOutsideLocalhost: string[] = []
  page.on('console', (message) => {
    const worthReading = message.type() === 'error' || message.type() === 'warning'
    // Taking a screenshot makes the software renderer of headless Chromium read the canvas
    // back and warn about it. That is the camera, not the app.
    if (worthReading && !message.text().includes('GL Driver Message')) {
      complaints.push(`${message.type()}: ${message.text()}`)
    }
  })
  page.on('pageerror', (error) => complaints.push(`uncaught: ${error.message}`))
  page.on('request', (sent) => {
    const url = new URL(sent.url())
    const isWeb = url.protocol === 'http:' || url.protocol === 'https:'
    if (isWeb && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      requestsOutsideLocalhost.push(sent.url())
    }
  })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  await capture(page, size, '1-overview')

  await page.getByRole('switch', { name: 'Copernicus damage layer' }).click()
  await expect(page.getByTestId('summary-residents-longer-drive')).toBeVisible()
  await capture(page, size, '2-layer-on')

  const firstSection = page
    .getByRole('list', { name: 'Destroyed road sections' })
    .getByRole('listitem')
    .first()
    .getByRole('button')
  await firstSection.click()
  await expect(firstSection).toHaveAttribute('aria-pressed', 'true')
  await capture(page, size, '3-section-picked')

  const showEvidence = page.getByRole('button', { name: 'Show evidence' })
  await showEvidence.click()
  const card = page.getByRole('dialog', { name: /^Evidence for section/ })
  await expect(card).toBeVisible()
  await expect(card.getByRole('button', { name: 'Close' }), 'focus moves into the card').toBeFocused()
  await capture(page, size, '4-evidence')

  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  await expect(showEvidence, 'focus returns to the button').toBeFocused()

  expect(complaints, 'console errors and warnings').toEqual([])
  expect(requestsOutsideLocalhost, 'requests outside localhost').toEqual([])
})
