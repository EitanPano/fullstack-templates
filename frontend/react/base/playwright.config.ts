import { defineConfig, devices } from '@playwright/test'

import { e2eApiPort } from './scripts/e2e-api-port' // @server
import { e2eDatabaseUrl } from './scripts/e2e-database-url' // @server:database

// Two modes. By default Playwright starts the API and the production build of this app // @server
// Two modes. By default Playwright starts the production build of this app // @noserver
// @server-start
// (`vite build`, then `vite preview` on the template's port, which forwards /api to the API), so
// a journey exercises the real contract on the bundle the image serves. With E2E_BASE_URL set
// @server-end
// (`vite build`, then `vite preview` on the template's port) // @noserver
// so a journey exercises the bundle the image serves. With E2E_BASE_URL set // @noserver
// (the catalog's case runner does, against the Compose stack) it starts nothing and targets that
// origin.
// A blank value (a CI variable exported empty) counts as unset.
const external = process.env.E2E_BASE_URL?.trim() || undefined
const origin = external ?? 'http://127.0.0.1:__PORT__'
// @server-start
// E2E_API_PORT runs this suite beside another package's: its API starts on that port, on a
// database of its own, and everything that names the API follows. This app's own port never
// moves. Unset or blank changes nothing; E2E_BASE_URL (a running stack) ignores it.
const apiPort = external ? undefined : e2eApiPort(process.env.E2E_API_PORT)
const apiOrigin = apiPort ? `http://127.0.0.1:${apiPort}` : 'http://127.0.0.1:__SERVER_PORT__'
// @server-end
// @server:database-start
// The browser-test database (app_e2e), never the development one. E2E_DATABASE_URL overrides it,
// and anything that is not a *_e2e database is refused when the config loads. Container mode
// starts no API, so it neither reads nor checks the variable.
const databaseUrl = external
  ? ''
  : e2eDatabaseUrl(process.env.E2E_DATABASE_URL, '__SERVER_E2E_DATABASE_URL__', apiPort)
// @server:database-end

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
  },
  projects: [
    // A test tagged @phone or @desktop belongs to one project; the other project's filter
    // leaves it out, so nothing skips at run time (a skip hides a test from the count).
    // Every journey, with its axe scan, on a touch phone.
    { name: 'phone', use: { ...devices['Pixel 7'] }, grepInvert: /@desktop/ },
    // The shell's desktop densities and the desktop screens.
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      testMatch: ['**/shell.spec.ts', '**/screens.spec.ts'],
      grepInvert: /@phone/,
    },
  ],
  webServer: external
    ? undefined
    : [
        // @server-start
        {
          // A fresh API every run (never a leftover one with someone's data), with its limits
          // scaled so the suite does not trip them. Playwright starts web servers before its
          // global setup, so the browser-test database is prepared in the same command, before
          // the API connects to it.
          command: '__SERVER_E2E_DB_COMMAND__ && __SERVER_START_COMMAND__', // @server:database
          command: '__SERVER_START_COMMAND__', // @noserver:database
          cwd: '../__SERVER_DIR__',
          url: `${apiOrigin}/api/health`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            RATE_LIMIT_SCALE: '100',
            ...(apiPort ? { PORT: String(apiPort) } : {}),
            E2E_DATABASE_URL: databaseUrl, // @server:database
            DATABASE_URL: databaseUrl, // @server:database
          },
        },
        // @server-end
        {
          // The production bundle behind `vite preview`, which proxies /api to the API above // @server
          // (vite.config.ts). The build runs first, so a broken bundle fails here. // @server
          // The production bundle behind `vite preview`. The build runs first, so a broken bundle // @noserver
          // fails here. // @noserver
          command: 'bun run build && bun run preview',
          url: origin,
          reuseExistingServer: false,
          timeout: 300_000,
          ...(apiPort ? { env: { API_URL: apiOrigin } } : {}), // @server
        },
      ],
})
