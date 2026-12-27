import { defineConfig } from '@playwright/test'
const target = process.env.DEMO_URL || 'http://127.0.0.1:4199/'
export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  workers: 3,
  use: {
    channel: process.env.PW_CHANNEL || 'chrome',
    baseURL: target,
    viewport: { width: 1366, height: 900 },
    reducedMotion: 'reduce',
  },
  webServer: process.env.DEMO_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4199 --strictPort',
        url: target,
        reuseExistingServer: true,
      },
})
