// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

import { e2eDatabaseUrl } from '../../scripts/e2e-database-url'

const DEFAULT = 'postgres://app:app@127.0.0.1:5432/app_e2e'

describe('e2eDatabaseUrl', () => {
  it('uses the configured *_e2e URL', () => {
    const url = 'postgres://u:p@db:5432/other_e2e'
    expect(e2eDatabaseUrl(url, DEFAULT)).toBe(url)
  })

  it('takes the default when the variable is unset, empty or blank', () => {
    expect(e2eDatabaseUrl(undefined, DEFAULT)).toBe(DEFAULT)
    expect(e2eDatabaseUrl('', DEFAULT)).toBe(DEFAULT)
    expect(e2eDatabaseUrl('   ', DEFAULT)).toBe(DEFAULT)
  })

  it('refuses a URL that is not an e2e database, whatever else its name contains', () => {
    for (const name of ['app', 'appe2e', 'app_e2e_old', 'e2e_app']) {
      expect(() => e2eDatabaseUrl(`postgres://app:app@127.0.0.1:5432/${name}`, DEFAULT)).toThrow(
        /ending in _e2e/,
      )
    }
  })

  it('refuses a dbname query that points the connection elsewhere', () => {
    expect(() =>
      e2eDatabaseUrl('postgres://app:app@127.0.0.1:5432/app_e2e?dbname=app', DEFAULT),
    ).toThrow(/dbname/)
  })

  it('words a malformed URL as the same refusal, not a bare Invalid URL', () => {
    expect(() => e2eDatabaseUrl('not a url', DEFAULT)).toThrow(/ending in _e2e/)
  })

  it('puts the API port in the default database name when isolated', () => {
    expect(e2eDatabaseUrl(undefined, DEFAULT, 4010)).toBe(
      'postgres://app:app@127.0.0.1:5432/app_4010_e2e',
    )
    expect(e2eDatabaseUrl('  ', DEFAULT, 4010)).toBe(
      'postgres://app:app@127.0.0.1:5432/app_4010_e2e',
    )
  })

  it('keeps user, host and query when it derives the name', () => {
    expect(
      e2eDatabaseUrl(undefined, 'postgres://u:p@db.example:5433/app_e2e?sslmode=disable', 4010),
    ).toBe('postgres://u:p@db.example:5433/app_4010_e2e?sslmode=disable')
  })

  it('uses an explicit URL as given, whatever the port', () => {
    const url = 'postgres://u:p@db:5432/other_e2e'
    expect(e2eDatabaseUrl(url, DEFAULT, 4010)).toBe(url)
  })

  it('leaves the default untouched without a port', () => {
    expect(e2eDatabaseUrl(undefined, DEFAULT, undefined)).toBe(DEFAULT)
  })

  it('still refuses a default that is not an e2e database when it derives', () => {
    expect(() => e2eDatabaseUrl(undefined, 'postgres://u:p@h/app', 4010)).toThrow(/ending in _e2e/)
  })
})

// The config is the one place that decides whether the guard runs: only when Playwright starts its
// own API. Container mode (E2E_BASE_URL) never reads the variable.
describe('playwright.config.ts', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  async function load(variables: Record<string, string>) {
    vi.resetModules()
    for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
    return import('../../playwright.config')
  }

  it('refuses a development database when it starts its own API', async () => {
    await expect(
      load({ E2E_BASE_URL: '', E2E_DATABASE_URL: 'postgres://u:p@h/app' }),
    ).rejects.toThrow(/ending in _e2e/)
  })

  it('derives the database name from E2E_API_PORT for the API it starts', async () => {
    const config = await load({
      E2E_BASE_URL: '',
      E2E_DATABASE_URL: '',
      E2E_API_PORT: '4010',
    })
    const servers = [config.default.webServer ?? []].flat()
    const env = servers.at(0)?.env
    expect(env?.['E2E_DATABASE_URL']).toBe(env?.['DATABASE_URL'])
    expect(env?.['E2E_DATABASE_URL']).toMatch(/\/app_4010_e2e$/)
  })

  it('uses an explicit E2E_DATABASE_URL as given beside E2E_API_PORT', async () => {
    const config = await load({
      E2E_BASE_URL: '',
      E2E_DATABASE_URL: 'postgres://u:p@h/mine_e2e',
      E2E_API_PORT: '4010',
    })
    const servers = [config.default.webServer ?? []].flat()
    expect(servers.at(0)?.env?.['DATABASE_URL']).toBe('postgres://u:p@h/mine_e2e')
  })

  it('does not check the variable in container mode, which starts no API', async () => {
    const config = await load({
      E2E_BASE_URL: 'http://127.0.0.1:3000',
      E2E_DATABASE_URL: 'postgres://u:p@h/app',
    })
    expect(config.default.webServer).toBeUndefined()
  })
})
