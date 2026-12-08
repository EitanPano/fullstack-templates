// playwright.config.ts belongs: the e2e run. `bun run test:e2e` builds the site, then Playwright
// serves it. A test tagged @phone or @desktop belongs to one project; the other project's filter
// leaves it out, so nothing skips at run time (a skip hides a test from the count).
// It does not belong: a test, or anything that reaches a development database.
import { defineConfig, devices } from '@playwright/test'

// @server-start
// Two modes. By default Playwright starts the server package's own chain (its e2e database, then
// its `start`, which assembles this build with the API and serves both on one origin) with
// its limits scaled so the suite does not trip them, and tests that origin. With E2E_BASE_URL set
// nothing is started.
// @server-end
// @noserver-start
// Two modes. By default Playwright serves the built site (`astro preview`) on the template's port
// and tests it. With E2E_BASE_URL set nothing is started.
// @noserver-end
// A blank value (a CI variable exported empty) counts as unset.
const external = process.env.E2E_BASE_URL?.trim() || undefined
// @server-start
// E2E_API_PORT (ADR 0023) lets this suite run beside another suite of the project: the API starts
// on that port, with its own state and build under .e2e-state/p<port>/, and every address follows.
// Unset or blank, nothing changes. An invalid value throws; E2E_BASE_URL makes it moot.
function isolatedPort(): number | undefined {
  const raw = process.env.E2E_API_PORT?.trim()
  if (external !== undefined || !raw) return undefined
  const port = /^\d+$/.test(raw) ? Number(raw) : NaN
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`E2E_API_PORT must be a port from 1 to 65535, got "${raw}"`)
  }
  return port
}
const isolated = isolatedPort()
const apiPort = isolated ?? __SERVER_PORT__
const own = `.e2e-state/p${String(isolated)}`
// What the isolated run adds to the database command and to the start command.
const dbArgs = isolated === undefined ? '' : ` --persist-to ${own}/state`
// Typed string, not a literal: a server without a database has an empty command here.
const dbCommand: string = '__SERVER_E2E_DB_COMMAND__'
const startArgs = isolated === undefined ? '' : ` --port ${String(isolated)} --persist-to ${own}/state --out ${own}/dist`
// @server-end
// @nofrontends-start
const origin = external ?? 'http://127.0.0.1:__PORT__' // @noserver
const origin = external ?? `http://127.0.0.1:${String(apiPort)}` // @server
// @nofrontends-end
// @frontends-start
// One of several frontends: the API serves each on its own host. Chromium resolves *.localhost
// itself; a Node-side request (the `request` fixture of support.ts) cannot, and goes to 127.0.0.1
// with the host header set. The API's chain starts with `--only` so only this frontend's build is
// assembled.
const origin = external ?? `http://__PACKAGE_DIR__.localhost:${String(apiPort)}`
// @frontends-end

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
    : {
        // @server-start
        // Playwright starts web servers before any global setup, so the e2e database and the
        // server are one command, run in the server's directory. The pages are assembled from
        // dist/, which `bun run test:e2e` built first.
        command: [
          dbCommand ? `${dbCommand}${dbArgs}` : '',
          `__SERVER_START_COMMAND__${startArgs}`, // @nofrontends
          `__SERVER_START_COMMAND__ --only __PACKAGE_DIR__${startArgs}`, // @frontends
        ]
          .filter(Boolean)
          .join(' && '),
        cwd: '../__SERVER_DIR__',
        url: `${origin}/api/health`, // @nofrontends
        url: `http://127.0.0.1:${String(apiPort)}/api/health`, // @frontends
        env: { RATE_LIMIT_SCALE: '100' },
        // @server-end
        // @noserver-start
        command: 'bun run preview',
        url: origin,
        // @noserver-end
        reuseExistingServer: false,
        timeout: 180_000,
      },
})
