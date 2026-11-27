import { dirname, join } from 'node:path'
import { expect, test } from '@playwright/test'
import { screenName, screens } from './screens.ts'

for (const path of screens) {
  test(`screenshot of ${path}`, async ({ page }, testInfo) => {
    await page.goto(path)

    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toBeVisible()

    const frontendDir = dirname(testInfo.config.configFile ?? '')
    await page.screenshot({
      path: join(frontendDir, 'shots', `${screenName(path)}.png`),
      fullPage: true,
    })
  })
}
