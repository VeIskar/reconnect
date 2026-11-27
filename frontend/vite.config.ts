import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Playwright starts its own API on another port and points the proxy at it here,
// so an e2e run never talks to a dev server that happens to hold port 8000.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': apiTarget,
    },
  },
  test: {
    // The default pattern would also collect the Playwright specs in tests/e2e.
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
