import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { screens } from './screens.ts'

for (const path of screens) {
  test(`axe finds no violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()

    const results = await new AxeBuilder({ page }).analyze()

    const violations = results.violations.map(
      (violation) =>
        `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
    )
    expect(violations).toEqual([])
  })
}
