import { defineConfig } from '@playwright/test'
import e2e from './playwright.config.ts'

// The locked acceptance and axe specs against the real files of data/processed (T-11). The specs
// read every expected number from the API, so they need no change; the API pins the fixture
// in playwright.config.ts, and only its data directory is swapped here.
const [api, web] = e2e.webServer as NonNullable<typeof e2e.webServer>[]

export default defineConfig({
  ...e2e,
  testMatch: ['acceptance.spec.ts', 'axe.spec.ts'],
  webServer: [{ ...api, env: { RECONNECT_DATA_DIR: 'data/processed' } }, web],
})
