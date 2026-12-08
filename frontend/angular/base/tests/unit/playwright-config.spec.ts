// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

async function load(variables: Record<string, string>) {
  vi.resetModules()
  for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
  return (await import('../../playwright.config')).default
}

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')

describe('playwright.config.ts', () => {
  it('takes a blank E2E_BASE_URL as unset and starts its own servers', async () => {
    // A CI variable exported empty must not become the origin ('' would start servers on no URL).
    const config = await load({ E2E_BASE_URL: '   ', E2E_DATABASE_URL: 'postgres://u:p@h/app_e2e' })

    expect(config.use?.baseURL).toMatch(/^http:\/\/127\.0\.0\.1:\S+$/) // @noserver:serverless
    expect(config.use?.baseURL).toMatch(/^http:\/\/__PACKAGE_DIR__\.localhost:\S+$/) // @server:serverless
    expect(config.webServer).toBeDefined()
  })

  it('keeps an explicit E2E_BASE_URL and starts nothing', async () => {
    const config = await load({ E2E_BASE_URL: 'http://127.0.0.1:3000' })

    expect(config.use?.baseURL).toBe('http://127.0.0.1:3000')
    expect(config.webServer).toBeUndefined()
  })

  it('never retries, forbids .only, blocks service workers and keeps a trace on failure', async () => {
    const config = await load({ E2E_BASE_URL: 'http://127.0.0.1:3000' })

    expect(config.retries).toBe(0)
    expect(config.forbidOnly).toBe(true)
    expect(config.use?.serviceWorkers).toBe('block')
    expect(config.use?.trace).toBe('retain-on-failure')
  })

  it('routes the touch and desktop checks by tag, so no spec skips at run time', async () => {
    const config = await load({ E2E_BASE_URL: 'http://127.0.0.1:3000' })
    const project = (name: string) => config.projects?.find((p) => p.name === name)

    expect(config.projects?.map((p) => p.name)).toEqual(['phone', 'desktop'])
    expect(project('phone')?.grepInvert).toEqual(/@desktop/)
    expect(project('desktop')?.grepInvert).toEqual(/@phone/)
    expect(project('desktop')?.testMatch).toEqual(['**/shell.spec.ts', '**/screens.spec.ts'])
    expect(read('../e2e/shell.spec.ts')).not.toMatch(/\.skip\(/)
  })

  it('starts a fresh API and the built app, never a leftover server', async () => {
    const config = await load({ E2E_BASE_URL: '', E2E_DATABASE_URL: 'postgres://u:p@h/app_e2e' })
    const servers = [config.webServer ?? []].flat()

    expect(servers.length).toBeGreaterThanOrEqual(1)
    for (const server of servers) expect(server.reuseExistingServer).toBe(false)
    const app = servers.at(-1)
    expect(app?.command).toBe('bun run build && node scripts/e2e-static.mjs') // @noserver:serverless
    // Beside the Worker one server builds this app, then runs the Worker's chain for this frontend. // @server:serverless
    expect(servers).toHaveLength(1) // @server:serverless
    expect(app?.command).toBe( // @server:serverless
      'bun run build && cd ../__SERVER_DIR__ && __SERVER_E2E_DB_COMMAND__ && __SERVER_START_COMMAND__ --only __PACKAGE_DIR__', // @server:serverless
    ) // @server:serverless
    expect(app?.timeout).toBe(300_000)
  })

  // @server-start
  const first = async (variables: Record<string, string>) => {
    const config = await load({
      E2E_BASE_URL: '',
      E2E_DATABASE_URL: 'postgres://u:p@h/app_e2e',
      ...variables,
    })
    const servers = [config.webServer ?? []].flat()
    return { config, servers, api: servers.at(0) }
  }

  describe('E2E_API_PORT', () => {
    it('keeps the template port and adds no PORT when unset or blank', async () => {
      for (const value of ['', '   ']) {
        const { api, config } = await first({ E2E_API_PORT: value })
        expect(api?.url).toBe('http://127.0.0.1:__SERVER_PORT__/api/health')
        expect(api?.env?.['PORT']).toBeUndefined() // @noserver:serverless
        expect(config.use?.baseURL).toMatch(/^http:\/\/127\.0\.0\.1:\S+$/) // @noserver:serverless
        expect(config.use?.baseURL).toBe('http://__PACKAGE_DIR__.localhost:__SERVER_PORT__') // @server:serverless
      }
    })

    it('moves the health check to the port', async () => {
      const { api } = await first({ E2E_API_PORT: '4010' })
      expect(api?.url).toBe('http://127.0.0.1:4010/api/health')
    })

    it('refuses a value that is not a port', async () => {
      for (const value of ['abc', '0', '65536', '40.5', '-1', '4010x']) {
        await expect(first({ E2E_API_PORT: value })).rejects.toThrow(/E2E_API_PORT/)
      }
    })

    it('ignores the variable, even a bad one, when E2E_BASE_URL points at a stack', async () => {
      const config = await load({ E2E_BASE_URL: 'http://127.0.0.1:3000', E2E_API_PORT: 'abc' })
      expect(config.webServer).toBeUndefined()
      expect(config.use?.baseURL).toBe('http://127.0.0.1:3000')
    })
  })
  // @server-end

  // @server-start
  // Beside a process server (not the Worker) the API reads PORT and the static server API_URL. // @noserver:serverless
  it('hands the port to the API and to the static server', async () => { // @noserver:serverless
    const { servers, api, config } = await first({ E2E_API_PORT: '4010' }) // @noserver:serverless
    expect(api?.env?.['PORT']).toBe('4010') // @noserver:serverless
    expect(servers.at(-1)?.env?.['API_URL']).toBe('http://127.0.0.1:4010') // @noserver:serverless
    expect(config.use?.baseURL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/) // @noserver:serverless
  }) // @noserver:serverless

  it('leaves the static server environment alone when unset', async () => { // @noserver:serverless
    const { servers } = await first({ E2E_API_PORT: '' }) // @noserver:serverless
    expect(servers.at(-1)?.env).toBeUndefined() // @noserver:serverless
  }) // @noserver:serverless
  // @server-end

  // @server:serverless-start
  describe('E2E_API_PORT beside the Worker', () => {
    it('gives the Worker its own port, state and build folder', async () => {
      const { api, config } = await first({ E2E_API_PORT: '8790' })
      expect(api?.command).toBe(
        'bun run build && cd ../__SERVER_DIR__ && __SERVER_E2E_DB_COMMAND__ --persist-to .e2e-state/p8790/state && __SERVER_START_COMMAND__ --only __PACKAGE_DIR__ --port 8790 --persist-to .e2e-state/p8790/state --out .e2e-state/p8790/dist',
      )
      expect(config.use?.baseURL).toBe('http://__PACKAGE_DIR__.localhost:8790')
      expect(api?.env?.['PORT']).toBeUndefined()
    })
  })
  // @server:serverless-end
})
