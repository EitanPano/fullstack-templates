import { afterEach, describe, expect, it, vi } from 'vitest'

import { e2eApiPort } from '../../scripts/e2e-api-port'

describe('e2eApiPort', () => {
  it('is undefined when the variable is unset, empty or blank', () => {
    expect(e2eApiPort(undefined)).toBeUndefined()
    expect(e2eApiPort('')).toBeUndefined()
    expect(e2eApiPort('   ')).toBeUndefined()
  })

  it('is the port, trimmed', () => {
    expect(e2eApiPort('4010')).toBe(4010)
    expect(e2eApiPort(' 8001 ')).toBe(8001)
    expect(e2eApiPort('1')).toBe(1)
    expect(e2eApiPort('65535')).toBe(65535)
  })

  it('refuses anything that is not an integer port, naming the variable', () => {
    for (const value of ['abc', '0', '65536', '-1', '40.5', '4e3', '0x10', '40 10']) {
      expect(() => e2eApiPort(value), value).toThrow(/E2E_API_PORT/)
    }
  })
})

// The first import of the config loads Playwright, which can pass 5 s on a busy machine.
const LOAD = 30_000

type Server = { command?: string; url?: string; env?: Record<string, string> }

describe('playwright.config.ts with E2E_API_PORT', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  async function load(env: Record<string, string | undefined>) {
    vi.resetModules()
    vi.stubEnv('E2E_BASE_URL', '')
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
    const config = (await import('../../playwright.config')).default
    const [api, app] = config.webServer as [Server, Server]
    return { config, api, app }
  }

  it('keeps the template ports and adds no PORT when unset or blank', async () => {
    for (const value of [undefined, '', '  ']) {
      const { config, api, app } = await load({ E2E_API_PORT: value })

      expect(api.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/health$/)
      expect(api.env).not.toHaveProperty('PORT')
      expect(app.env?.API_URL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
      expect(config.use?.baseURL).toMatch(/^http:\/\/127\.0\.0\.1:(\d+|__PORT__)$/)
    }
  }, LOAD)

  it('starts the API on the port and points the frontend at it, its own port unchanged', async () => {
    const unset = await load({ E2E_API_PORT: undefined })
    const { config, api, app } = await load({ E2E_API_PORT: '4010' })

    expect(api.url).toBe('http://127.0.0.1:4010/api/health')
    expect(api.env?.PORT).toBe('4010')
    expect(app.env?.API_URL).toBe('http://127.0.0.1:4010')
    expect(config.use?.baseURL).toBe(unset.config.use?.baseURL)
    expect(app.url).toBe(unset.app.url)
    expect(api.command).toBe(unset.api.command)
  }, LOAD)

  it('refuses an invalid port when the config loads', async () => {
    for (const value of ['abc', '0', '65536', '4010.5']) {
      await expect(load({ E2E_API_PORT: value }), value).rejects.toThrow(/E2E_API_PORT/)
    }
  }, LOAD)

  it('ignores the variable, valid or not, when E2E_BASE_URL names a running stack', async () => {
    vi.resetModules()
    vi.stubEnv('E2E_BASE_URL', 'http://127.0.0.1:3000')
    vi.stubEnv('E2E_API_PORT', 'not-a-port')
    const config = (await import('../../playwright.config')).default

    expect(config.webServer).toBeUndefined()
  }, LOAD)
})
