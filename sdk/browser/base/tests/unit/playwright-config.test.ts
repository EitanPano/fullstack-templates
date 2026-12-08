// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

async function load(variables: Record<string, string>) {
  vi.resetModules()
  vi.stubEnv('E2E_API_PORT', '')
  vi.stubEnv('E2E_DATABASE_URL', '')
  for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
  const config = (await import('../../playwright.config')).default
  const servers = [config.webServer ?? []].flat()
  const api = servers.at(0)
  return { servers, api, env: api?.env ?? {} }
}

describe('playwright.config.ts E2E_API_PORT', () => {
  it('keeps the template API port and adds no PORT when unset or blank', async () => {
    for (const value of ['', '   ']) {
      const { api, env } = await load({ E2E_API_PORT: value })
      expect(api?.url).toBe('http://127.0.0.1:__SERVER_PORT__/api/health')
      expect(env['PORT']).toBeUndefined()
      expect(api?.command).not.toMatch(/--port|--persist-to/)
    }
  })

  it('moves the API, its health check and what the hosts are told about it to the port', async () => {
    const { api, servers } = await load({ E2E_API_PORT: '4010' })
    expect(api?.url).toBe('http://127.0.0.1:4010/api/health')
    expect(api?.env?.['SDK_KEYS']).toMatch(/^pk_e2e_listed=http:\/\/127\.0\.0\.1:__PORT__$/)
    // The hosts keep their own ports and learn the API's.
    expect(servers.slice(1).map((server) => server.command)).toEqual([
      expect.stringMatching(/host-server\.mjs __PORT__ http:\/\/localhost:4010 /),
      expect.stringMatching(/host-server\.mjs \d+ http:\/\/localhost:4010 /),
    ])
  })

  it('refuses a value that is not a port', async () => {
    for (const value of ['abc', '0', '65536', '40.5']) {
      await expect(load({ E2E_API_PORT: value })).rejects.toThrow(/E2E_API_PORT/)
    }
  })

  // @noserver:serverless-start
  it('hands the port to a process server', async () => {
    const { env } = await load({ E2E_API_PORT: '4010' })
    expect(env['PORT']).toBe('4010')
  })
  // @noserver:serverless-end

  // @server:database-start
  it('gives the API the default database with the port in its name', async () => {
    const { env } = await load({ E2E_API_PORT: '4010' })
    expect(env['E2E_DATABASE_URL']).toBe(env['DATABASE_URL'])
    expect(env['DATABASE_URL']).toMatch(/\/app_4010_e2e$/)
  })

  it('uses an explicit E2E_DATABASE_URL as given', async () => {
    const { env } = await load({
      E2E_API_PORT: '4010',
      E2E_DATABASE_URL: 'postgres://u:p@h/mine_e2e',
    })
    expect(env['DATABASE_URL']).toBe('postgres://u:p@h/mine_e2e')
  })

  it('keeps the default database when unset', async () => {
    const { env } = await load({})
    expect(env['DATABASE_URL']).toMatch(/\/app_e2e$/)
  })
  // @server:database-end

  // @server:serverless-start
  it('prepares the Worker state first, then starts it on its own port, state and folder', async () => {
    const { api } = await load({ E2E_API_PORT: '8790' })
    const state = '.e2e-state/p8790/state'
    const db: string = '__SERVER_E2E_DB_COMMAND__'
    const expected = `${db ? `${db} --persist-to ${state} && ` : ''}__SERVER_START_COMMAND__ --port 8790 --persist-to ${state} --out .e2e-state/p8790/dist > `
    expect(api?.command?.startsWith(expected)).toBe(true)
  })

  it('starts the Worker as before when unset', async () => {
    const { api } = await load({})
    expect(api?.command).toMatch(/^__SERVER_START_COMMAND__ > /)
  })
  // @server:serverless-end
})
