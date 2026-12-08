import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { defineConfig, devices } from '@playwright/test'

import {
  API_LOG,
  API_ORIGIN,
  API_PORT,
  E2E_API_PORT,
  LISTED_ORIGIN,
  LISTED_PORT,
  SDK_KEY,
  UNLISTED_PORT,
} from './tests/e2e/hosts'
import { e2eDatabaseUrl } from './tests/e2e/isolation' // @server:database

// A guest behaves differently in each engine (ADR 0020 F4), so every spec runs in all three. The
// screens spec runs in two projects of its own, `phone` and `desktop`, and in none of the three.
// Playwright starts, fresh each run: the API from the server package, serving the test build of
// the SDK (the fixture module, written by `build:e2e`) from SDK_DIR, and two host fixture
// servers on another site than the API. The API lists the first host for the key, not the second.
// @server:database-start
// The browser-test database (app_e2e), never the development one; with E2E_API_PORT its name takes
// the port (isolation.ts).
const databaseUrl = e2eDatabaseUrl(
  process.env.E2E_DATABASE_URL,
  '__SERVER_E2E_DATABASE_URL__',
  E2E_API_PORT,
)
// @server:database-end

const SCREENS = '**/screens.spec.ts'

// The API's output goes to a file the specs read, to see what reached the server (hosts.ts).
mkdirSync(dirname(API_LOG), { recursive: true })
const toLog = ` > "${API_LOG}" 2>&1`

// Beside the Worker an isolated suite prepares its own state first (its folder is new and empty),
// then starts on its own port, state and build folder. Unset, the command is the start command.
const isolate = (command: string) => command // @noserver:serverless
// @server:serverless-start
const state = E2E_API_PORT ? `.e2e-state/p${String(E2E_API_PORT)}` : ''
const dbCommand = '__SERVER_E2E_DB_COMMAND__'
const isolate = (command: string) =>
  state
    ? [
        dbCommand && `${dbCommand} --persist-to ${state}/state`,
        `${command} --port ${String(API_PORT)} --persist-to ${state}/state --out ${state}/dist`,
      ]
        .filter(Boolean)
        .join(' && ')
    : command
// @server:serverless-end

const host = (port: number) =>
  `node tests/e2e/host-server.mjs ${port} ${API_ORIGIN} ${LISTED_ORIGIN} ${SDK_KEY}`

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  // The cap keeps WebKit's browser process alive on a laptop: with a worker per core it was seen to
  // drop its connection mid-run ("Target page, context or browser has been closed").
  workers: 6,
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: SCREENS },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: SCREENS },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: SCREENS },
    {
      name: 'phone',
      use: { ...devices['Desktop Safari'], viewport: { width: 390, height: 844 } },
      testMatch: SCREENS,
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      testMatch: SCREENS,
    },
  ],
  webServer: [
    {
      // A fresh API every run, with its limits scaled so the suite does not trip them. Playwright
      // starts web servers before any global setup, so the browser-test database is prepared in
      // the same command, before the API connects to it.
      command: `${isolate('__SERVER_E2E_DB_COMMAND__ && __SERVER_START_COMMAND__')}${toLog}`, // @server:database
      command: `${isolate('__SERVER_START_COMMAND__')}${toLog}`, // @noserver:database
      cwd: '../__SERVER_DIR__',
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        RATE_LIMIT_SCALE: '100',
        SDK_KEYS: `${SDK_KEY}=${LISTED_ORIGIN}`,
        SDK_DIR: resolve(import.meta.dirname, 'tests/e2e/.build/cdn'),
        SDK_ENABLED: 'true',
        ...(E2E_API_PORT ? { PORT: String(E2E_API_PORT) } : {}), // @noserver:serverless
        E2E_DATABASE_URL: databaseUrl, // @server:database
        DATABASE_URL: databaseUrl, // @server:database
      },
    },
    {
      command: host(LISTED_PORT),
      url: `${LISTED_ORIGIN}/`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: host(UNLISTED_PORT),
      url: `http://127.0.0.1:${UNLISTED_PORT}/`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
})
