import { defineConfig, devices } from '@playwright/test'

// Ports of their own, so a run tests this checkout even while a dev server
// (this one or another worktree's) holds 8000 and 5173.
const apiPort = 8100
const webPort = 5273
const apiUrl = `http://localhost:${apiPort}`
const webUrl = `http://localhost:${webPort}`

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: webUrl,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `../backend/.venv/bin/python -m uvicorn app.main:app --app-dir ../backend --port ${apiPort}`,
      url: `${apiUrl}/health`,
      reuseExistingServer: false,
    },
    {
      command: `npm run dev -- --port ${webPort} --strictPort`,
      url: webUrl,
      env: { API_PROXY_TARGET: apiUrl },
      reuseExistingServer: false,
    },
  ],
})
