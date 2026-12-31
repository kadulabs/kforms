import { defineConfig, devices } from '@playwright/test'

const port = 3100
const baseURL = process.env.E2E_URL ?? `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    locale: 'es-ES',
    trace: 'retain-on-failure',
    // The field of a date asks for the day or the month first as the browser does, and not as the page says.
    launchOptions: { env: { ...process.env, LANGUAGE: 'es' } },
  },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    // The narrowest window that has to work: WCAG asks for 320, and phones start in 360.
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 320, height: 640 } } },
  ],
  // With E2E_URL, the tests go to a system that is already running.
  ...(!process.env.E2E_URL && {
    webServer: {
      command: 'node e2e/server.ts',
      env: { PORT: String(port) },
      url: `${baseURL}/healthz`,
      // The first time it has to download the images of the database and of the sign-on.
      timeout: 5 * 60_000,
    },
  }),
})
