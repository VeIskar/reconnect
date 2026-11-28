import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import e2e from '../../playwright.config.ts'

// Walks the demo flow of SPEC.md and saves one picture per click, at the two sizes a
// projector is likely to have. Run with `npm run shots:demo`. It is not part of
// `npm run test:e2e`: the locked specs stay the three that the task contracts count.
const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const servers = Array.isArray(e2e.webServer) ? e2e.webServer : []

export default defineConfig({
  ...e2e,
  testDir: '.',
  testMatch: '*.capture.ts',
  outputDir: resolve(frontendDir, 'test-results/demo'),
  // The two sizes share the API and the dev server, so they run one after the other.
  workers: 1,
  projects: [
    { name: '720p', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: '1080p', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } } },
  ],
  // The commands of the e2e config are written for the frontend directory.
  webServer: servers.map((server) => ({ ...server, cwd: frontendDir })),
})
