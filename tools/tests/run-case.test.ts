import { describe, expect, test } from 'bun:test'
import { loadCatalog } from '../lib/catalog'
import { listCases } from '../lib/cases'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  appEnvironment,
  runCase,
  type Capture,
  type Options,
  type Probe,
  type ProbeResult,
} from '../lib/run-case'
import { FIXTURE, copyFixture, tempDir } from './helpers'

const catalog = loadCatalog(FIXTURE)
const find = (id: string) => {
  const found = listCases(catalog).find((c) => c.id === id)
  if (!found) throw new Error(`no case ${id}`)
  return found
}
const OFF: Options = {
  e2e: false,
  installBrowsers: false,
  keep: false,
  withServices: false,
  withApp: false,
}
const ON: Options = { ...OFF, withServices: true }

function recorder(failOn?: string) {
  const calls: { line: string; cwd: string }[] = []
  const runner = (line: string, cwd: string) => {
    calls.push({ line, cwd })
    if (failOn !== undefined && line === failOn) throw new Error(`boom ${line}`)
  }
  return { calls, runner }
}
const lines = () => {
  const out: string[] = []
  return { out, log: (message: string) => out.push(message) }
}

describe('appEnvironment', () => {
  const plan = { providers: [{ manifest: { env: [{ name: 'DB', compose: 'fake://db' }] } }] }
  const run = (text: string) =>
    appEnvironment(text, plan as unknown as Parameters<typeof appEnvironment>[1])
  test('fills ${A-} and a bare ${A}, never the :- forms', () => {
    const env = run(['a: ${A-}', 'b: ${B:-}', 'c: ${C:-x}', 'd: ${D}'].join('\n'))
    expect(Object.keys(env).sort()).toEqual(['A', 'D', 'DB'])
  })
  test('a provider value wins over a generated one', () => {
    expect(run('x: ${DB-}').DB).toBe('fake://db')
  })
})

describe('runCase with services', () => {
  test('starts the provider, migrates, checks, tests the database, then tears down', async () => {
    const { calls, runner } = recorder()
    await runCase(catalog, find('server/mini/fake'), tempDir(), ON, runner, lines().log)
    const up = calls[0]?.line ?? ''
    const project = up.match(/^docker compose -p (\S+) up -d --wait database$/)?.[1]
    expect(project).toMatch(/^[a-z0-9][a-z0-9_-]*$/)
    expect(calls.map((c) => c.line.replace(project as string, '<p>'))).toEqual([
      'docker compose -p <p> up -d --wait database',
      'bun run db:migrate',
      'bun ./ok.ts',
      'bun run test:db',
      'docker compose -p <p> down -v --remove-orphans',
    ])
    expect(calls[0]?.cwd).toBe(calls[4]?.cwd as string)
  })
  test('project names differ between runs', async () => {
    const a = recorder()
    const b = recorder()
    await runCase(catalog, find('server/mini/fake'), tempDir(), ON, a.runner, lines().log)
    await runCase(catalog, find('server/mini/fake'), tempDir(), ON, b.runner, lines().log)
    expect(a.calls[0]?.line).not.toBe(b.calls[0]?.line)
  })
  test('tears down when a step fails and throws the original error', async () => {
    const { calls, runner } = recorder('bun ./ok.ts')
    await expect(
      runCase(catalog, find('server/mini/fake'), tempDir(), ON, runner, lines().log),
    ).rejects.toThrow('boom bun ./ok.ts')
    expect(calls.at(-1)?.line).toMatch(/ down -v --remove-orphans$/)
    expect(calls.some((c) => c.line === 'bun run test:db')).toBe(false)
  })
  test('a teardown failure fails the case without hiding the original error', async () => {
    const calls: string[] = []
    const runner = (line: string) => {
      calls.push(line)
      if (line === 'bun ./ok.ts') throw new Error('primary')
      if (line.includes(' down ')) throw new Error('teardown')
    }
    const { out, log } = lines()
    await expect(
      runCase(catalog, find('server/mini/fake'), tempDir(), ON, runner, log),
    ).rejects.toThrow('primary')
    expect(out.join('\n')).toContain('teardown')
  })
  test('a teardown failure alone fails the case', async () => {
    const runner = (line: string) => {
      if (line.includes(' down ')) throw new Error('teardown')
    }
    await expect(
      runCase(catalog, find('server/mini/fake'), tempDir(), ON, runner, lines().log),
    ).rejects.toThrow('teardown')
  })
})

describe('runCase without --with-services', () => {
  test('runs check only and prints the two SKIP lines', async () => {
    const { calls, runner } = recorder()
    const { out, log } = lines()
    await runCase(catalog, find('server/mini/fake'), tempDir(), OFF, runner, log)
    expect(calls.map((c) => c.line)).toEqual(['bun ./ok.ts'])
    expect(out).toEqual([
      'SKIP migrate backend: needs --with-services',
      'SKIP testDb backend: needs --with-services',
    ])
  })
})

describe('runCase without a capability', () => {
  test('runs exactly check, with or without --with-services', async () => {
    for (const options of [OFF, ON]) {
      const { calls, runner } = recorder()
      const { out, log } = lines()
      await runCase(catalog, find('server/mini/default'), tempDir(), options, runner, log)
      expect(calls.map((c) => c.line)).toEqual(['bun ./ok.ts'])
      expect(out).toEqual([])
    }
  })
})

// The fixture's fake case, marked as one that runs the app smoke.
function appCatalog(extra?: (root: string) => void) {
  const root = copyFixture('catalog')
  const file = path.join(root, 'server/mini/tests/cases.yaml')
  writeFileSync(
    file,
    readFileSync(file, 'utf8').replace(
      'name: fake\n    capabilities:',
      'name: fake\n    withApp: true\n    capabilities:',
    ),
  )
  extra?.(root)
  const loaded = loadCatalog(root)
  const found = listCases(loaded).find((c) => c.id === 'server/mini/fake')
  if (!found?.withApp) throw new Error('fixture case lost withApp')
  return { loaded, c: found }
}
const APP: Options = { ...OFF, withApp: true }
const ok: Probe = async () => ({ status: 200, body: 'ok' })

type Call = { line: string; vars: NodeJS.ProcessEnv | undefined }
function recordWithVars(failOn?: (line: string, vars?: NodeJS.ProcessEnv) => boolean) {
  const calls: Call[] = []
  const runner = (line: string, _cwd: string, vars?: NodeJS.ProcessEnv) => {
    calls.push({ line, vars })
    if (failOn?.(line, vars)) throw new Error(`boom ${line}`)
  }
  return { calls, runner }
}
const docker = (calls: Call[]) => calls.filter((c) => c.line.startsWith('docker'))
const upVars = (calls: Call[]) => calls.find((x) => x.line.includes(' up '))?.vars ?? {}

describe('runCase app smoke', () => {
  test('builds with the app profile and the case project, probes, then tears down', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars()
    const urls: string[] = []
    const probe: Probe = async (url) => {
      urls.push(url)
      return { status: 200, body: '' }
    }
    await runCase(loaded, c, tempDir(), APP, runner, lines().log, probe)
    const smoke = docker(calls)
    expect(smoke).toHaveLength(2)
    expect(smoke[0]?.line).toMatch(
      /^docker compose -p fullstack-server-mini-fake-[0-9a-f]{6} --profile app up --build --wait$/,
    )
    const project = smoke[0]?.line.match(/-p (\S+)/)?.[1]
    expect(smoke[1]?.line).toBe(`docker compose -p ${project} --profile app down -v`)
    expect(urls).toEqual(['http://127.0.0.1:4000/api/health'])
  })
  test('probes health then ready when the server declares both', async () => {
    const { loaded, c } = appCatalog((root) => {
      const manifest = path.join(root, 'server/mini/template.yaml')
      writeFileSync(
        manifest,
        readFileSync(manifest, 'utf8').replace(
          'health: /api/health',
          'health: /api/health\n  ready: /api/ready',
        ),
      )
    })
    const urls: string[] = []
    const probe: Probe = async (url) => {
      urls.push(url)
      return { status: 200, body: '' }
    }
    await runCase(loaded, c, tempDir(), APP, recordWithVars().runner, lines().log, probe)
    expect(urls).toEqual(['http://127.0.0.1:4000/api/health', 'http://127.0.0.1:4000/api/ready'])
  })
  test('tears down when the probe keeps failing, and reports status and body', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars()
    const probe: Probe = async () => ({ status: 503, body: 'not ready' })
    // The clock jumps 20 s per reading and the wait never sleeps for real, so 60 s pass quickly.
    let clock = 0
    const realNow = Date.now
    const realSetTimeout = globalThis.setTimeout
    Date.now = () => (clock += 20_000)
    globalThis.setTimeout = ((fn: () => void) => realSetTimeout(fn, 0)) as typeof setTimeout
    try {
      await expect(runCase(loaded, c, tempDir(), APP, runner, lines().log, probe)).rejects.toThrow(
        'status 503, body not ready',
      )
    } finally {
      Date.now = realNow
      globalThis.setTimeout = realSetTimeout
    }
    expect(docker(calls).at(-1)?.line).toMatch(/--profile app down -v$/)
  })
  test('tears down when up throws and rethrows that error', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars((line) => line.includes(' up '))
    const probe: Probe = async () => {
      throw new Error('probe must not run')
    }
    await expect(runCase(loaded, c, tempDir(), APP, runner, lines().log, probe)).rejects.toThrow(
      'boom docker compose',
    )
    // A failed smoke prints the container states and logs before the teardown destroys them.
    const verbs = docker(calls).map((d) => d.line.split(' --profile app ')[1])
    expect(verbs).toEqual(['up --build --wait', 'ps -a', 'logs --no-color --tail 200', 'down -v'])
    const project = docker(calls)[0]?.line.match(/-p (\S+)/)?.[1]
    expect(docker(calls)[1]?.line).toBe(`docker compose -p ${project} --profile app ps -a`)
  })
  test('a failing diagnostic is swallowed: the original error and the teardown still happen', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars(
      (line) => line.includes(' up ') || line.includes(' ps ') || line.includes(' logs '),
    )
    await expect(runCase(loaded, c, tempDir(), APP, runner, lines().log, ok)).rejects.toThrow(
      'boom docker compose -p',
    )
    expect(docker(calls).at(-1)?.line).toMatch(/--profile app down -v$/)
    expect(docker(calls)).toHaveLength(4)
  })
  test('a passing smoke runs no diagnostics', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars()
    await runCase(loaded, c, tempDir(), APP, runner, lines().log, ok)
    expect(docker(calls).some((d) => / (ps|logs) /.test(d.line))).toBe(false)
  })
  test('the variables hold the provider value and random secrets, never placeholders', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars()
    await runCase(loaded, c, tempDir(), APP, runner, lines().log, ok)
    const vars = upVars(calls)
    expect(vars.DATABASE_URL).toBe('fake://database:5432/app')
    expect(Buffer.from(vars.SECRET as string, 'base64')).toHaveLength(32)
    expect(vars.SECRET).not.toMatch(/change|placeholder|example/i)
  })
  test('a secret written ${NAME-} gets a random value, a defaulted one does not', async () => {
    const { loaded, c } = appCatalog((root) => {
      const file = path.join(root, 'server/mini/compose.yaml')
      writeFileSync(
        file,
        readFileSync(file, 'utf8')
          .replace('${SECRET}', '${SECRET-}')
          .replace('${TRUST_PROXY:-false}', '${TRUST_PROXY:-false} ${OTHER:-x}'),
      )
    })
    const { calls, runner } = recordWithVars()
    await runCase(loaded, c, tempDir(), APP, runner, lines().log, ok)
    const vars = upVars(calls)
    expect(Buffer.from(vars.SECRET as string, 'base64')).toHaveLength(32)
    expect(Object.keys(vars)).not.toContain('TRUST_PROXY')
    expect(Object.keys(vars)).not.toContain('OTHER')
  })
  test('a variable named only in a comment gets no value', async () => {
    const { loaded, c } = appCatalog((root) => {
      const file = path.join(root, 'server/mini/compose.yaml')
      writeFileSync(file, `# example: \${NOTE} is not used\n${readFileSync(file, 'utf8')}`)
    })
    const { calls, runner } = recordWithVars()
    await runCase(loaded, c, tempDir(), APP, runner, lines().log, ok)
    expect(Object.keys(upVars(calls))).not.toContain('NOTE')
    expect(Object.keys(upVars(calls))).toContain('SECRET')
  })
  test('random values differ between runs', async () => {
    const { loaded, c } = appCatalog()
    const secrets: string[] = []
    for (let i = 0; i < 2; i++) {
      const { calls, runner } = recordWithVars()
      await runCase(loaded, c, tempDir(), APP, runner, lines().log, ok)
      secrets.push(upVars(calls).SECRET as string)
    }
    expect(secrets[0]).not.toBe(secrets[1])
  })
  test('no secret value reaches the log, only the names', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars()
    const { out, log } = lines()
    await runCase(loaded, c, tempDir(), APP, runner, log, ok)
    const text = out.join('\n')
    expect(text).toContain('SECRET')
    expect(text).toContain('DATABASE_URL')
    for (const value of Object.values(upVars(calls))) expect(text).not.toContain(String(value))
  })
  test('a case without withApp runs no Docker command for the smoke', async () => {
    const { loaded } = appCatalog()
    const other = listCases(loaded).find((x) => x.id === 'server/mini/default')
    if (other === undefined) throw new Error('missing case')
    const { calls, runner } = recordWithVars()
    const { out, log } = lines()
    await runCase(loaded, other, tempDir(), APP, runner, log, ok)
    expect(docker(calls)).toEqual([])
    expect(out).toEqual([])
  })
  test('without --with-app a withApp case logs the skip and runs no Docker command', async () => {
    const { loaded, c } = appCatalog()
    const { calls, runner } = recordWithVars()
    const { out, log } = lines()
    await runCase(loaded, c, tempDir(), OFF, runner, log, ok)
    expect(docker(calls)).toEqual([])
    expect(out).toContain('SKIP app smoke: needs --with-app')
  })
})

// The per-mode smoke: a stack of the fixture server (port 4000) and either a static frontend
// (mini-spa, port 5173) or one that is not an SPA (mini-ui).
const INDEX =
  '<html><body><div id="root"></div><script type="module" crossorigin src="/assets/index-AbC12345.js"></script></body></html>'
const SPA_ROUTE = '/some/client/route'
const NOT_FOUND = JSON.stringify({
  error: { code: 'not_found', message: 'no route' },
  requestId: 'r1',
})
const PUBLIC_FILES =
  '/app/public\n/app/public/index.html\n/app/public/assets\n/app/public/assets/index-AbC12345.js'
// Spelled in two parts so no tool that scans for secret file names trips on the test data.
const DOTFILE = '/app/public/.' + 'env.local'

function stackCatalog(options: {
  frontend: 'mini-spa' | 'mini-ui'
  deploy?: string
  e2e?: boolean
}) {
  const root = copyFixture('catalog')
  const stack = options.frontend === 'mini-spa' ? 'mini-spa' : 'mini'
  const cases = path.join(root, `frontend/${options.frontend}/tests/cases.yaml`)
  const extra = `    withApp: true\n${options.deploy ? `    deploy: ${options.deploy}\n` : ''}`
  writeFileSync(
    cases,
    readFileSync(cases, 'utf8').replace(`stack: ${stack}\n`, (m) => m + extra),
  )
  if (options.e2e) {
    const manifest = path.join(root, `frontend/${options.frontend}/template.yaml`)
    writeFileSync(
      manifest,
      readFileSync(manifest, 'utf8').replace(
        '  contract: bun ./ok.ts\n',
        '  contract: bun ./ok.ts\n  testE2e: bun ./ok.ts e2e\n',
      ),
    )
  }
  const loaded = loadCatalog(root)
  const found = listCases(loaded).find((c) => c.id === `frontend/${options.frontend}/default`)
  if (!found?.withApp) throw new Error('fixture case lost withApp')
  return { loaded, c: found }
}

const ASSET = '/assets/index-AbC12345.js'
const GOOD_HEADERS: Record<string, string> = {
  'content-security-policy': "default-src 'self';script-src 'self'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'referrer-policy': 'no-referrer',
}
const PAGE_HEADERS = { ...GOOD_HEADERS, 'cache-control': 'no-cache' }
const ASSET_HEADERS = { ...GOOD_HEADERS, 'cache-control': 'public, max-age=31536000, immutable' }
// The refused paths the smoke asks for, as the fake site answers them.
const DOTFILE_PATH = '/.' + 'env'
const TRAVERSAL_PATH = '/..%2findex.html'
const refusal = (status = 404): ProbeResult => ({
  status,
  body: NOT_FOUND,
  contentType: 'application/json',
})

type Reply = ProbeResult | Error
// A fake site keyed by URL; `overrides` replaces single answers. `at` is the public port.
function site(at: number, overrides: Record<string, Reply> = {}) {
  const html = (body: string): ProbeResult => ({
    status: 200,
    body,
    contentType: 'text/html; charset=utf-8',
    headers: PAGE_HEADERS,
  })
  const base = `http://127.0.0.1:${String(at)}`
  const table: Record<string, Reply> = {
    'http://127.0.0.1:4000/api/health': { status: 200, body: '{}' },
    [`${base}/api/health`]: { status: 200, body: '{}' },
    [`${base}/`]: html(INDEX),
    [`${base}${SPA_ROUTE}`]: html(INDEX),
    [`${base}/api/nope`]: { status: 404, body: NOT_FOUND, contentType: 'application/json' },
    [`${base}${ASSET}`]: {
      status: 200,
      body: 'console.log(1)',
      contentType: 'text/javascript',
      headers: ASSET_HEADERS,
    },
    [`${base}${DOTFILE_PATH}`]: refusal(),
    [`${base}${TRAVERSAL_PATH}`]: refusal(400),
    [`${base}/assets/`]: refusal(),
    ...overrides,
  }
  const urls: string[] = []
  const probe: Probe = async (url) => {
    urls.push(url)
    const found = table[url]
    if (found === undefined) throw new Error(`unexpected ${url}`)
    if (found instanceof Error) throw found
    return found
  }
  return { probe, urls }
}
// Captured commands are matched by a fragment of their line; the first match answers.
function fakeCapture(answers: Record<string, string> = {}) {
  const asked: string[] = []
  const defaults = {
    'docker compose version --short': '5.5.0',
    'exec -T backend find /app/public': PUBLIC_FILES,
    'exec -T frontend id -u': '101',
  }
  const table = [...Object.entries(answers), ...Object.entries(defaults)]
  const capture: Capture = (line) => {
    asked.push(line.replace(/-p \S+ /, ''))
    const hit = table.find(([needle]) => line.includes(needle))
    if (hit === undefined) throw new Error(`unexpected capture ${line}`)
    return hit[1]
  }
  return { capture, asked }
}
const verbs = (calls: Call[]) => docker(calls).map((d) => d.line.split(' --profile app ')[1])
const e2eCalls = (calls: Call[]) => calls.filter((x) => x.line === 'bun ./ok.ts e2e')
const againstApp = (calls: Call[]) => e2eCalls(calls).filter((x) => x.vars?.E2E_BASE_URL)
const E2E: Options = { ...APP, e2e: true }
function smoke(
  built: ReturnType<typeof stackCatalog>,
  options: Options,
  probe: Probe,
  capture: Capture,
  failOn?: (line: string, vars?: NodeJS.ProcessEnv) => boolean,
) {
  const rec = recordWithVars(failOn)
  const result = runCase(
    built.loaded,
    built.c,
    tempDir(),
    options,
    rec.runner,
    lines().log,
    probe,
    capture,
  )
  return { calls: rec.calls, result }
}

describe('case deploy', () => {
  test('a case with deploy split generates split and one without generates the default', async () => {
    for (const [deploy, expected] of [
      ['split', 'split'],
      [undefined, 'single'],
    ] as const) {
      const built = stackCatalog({ frontend: 'mini-spa', deploy })
      const out = tempDir()
      await runCase(built.loaded, built.c, out, OFF, recordWithVars().runner, lines().log)
      expect(readFileSync(path.join(out, '.fullstack/catalog.yaml'), 'utf8')).toMatch(
        new RegExp(`^deploy: ${expected}$`, 'm'),
      )
      const compose = readFileSync(path.join(out, 'docker-compose.yml'), 'utf8')
      expect(compose.includes('scale: 0')).toBe(expected === 'single')
    }
  })
})

describe('app smoke, single', () => {
  const build = (e2e = false) => stackCatalog({ frontend: 'mini-spa', e2e })
  const at4000 = (path: string, reply: Reply) => ({ [`http://127.0.0.1:4000${path}`]: reply })
  const htmlReply = (body: string, contentType = 'text/html'): ProbeResult => ({
    status: 200,
    body,
    contentType,
    headers: PAGE_HEADERS,
  })
  test('checks the floor, boots, probes the SPA and the 404 on the server port, inspects public/', async () => {
    const { probe, urls } = site(4000)
    const { capture, asked } = fakeCapture()
    const { calls, result } = smoke(build(), APP, probe, capture)
    await result
    expect(urls).toEqual([
      'http://127.0.0.1:4000/api/health',
      'http://127.0.0.1:4000/',
      `http://127.0.0.1:4000${SPA_ROUTE}`,
      'http://127.0.0.1:4000/api/nope',
      `http://127.0.0.1:4000${ASSET}`,
      `http://127.0.0.1:4000${DOTFILE_PATH}`,
      `http://127.0.0.1:4000${TRAVERSAL_PATH}`,
      'http://127.0.0.1:4000/assets/',
    ])
    expect(asked).toEqual([
      'docker compose version --short',
      'docker compose --profile app exec -T backend find /app/public',
    ])
    expect(verbs(calls)).toEqual(['up --build --wait', 'down -v'])
  })
  test.each(['2.34.1', 'v2.29.1', '1.29.2'])(
    'Compose %s fails before anything is built',
    async (found) => {
      const { probe, urls } = site(4000)
      const { calls, result } = smoke(
        build(),
        APP,
        probe,
        fakeCapture({ 'docker compose version --short': found }).capture,
      )
      const shown = found.replace(/^v/, '').replace(/\./g, '\\.')
      await expect(result).rejects.toThrow(new RegExp(`2\\.35\\.0.*${shown}`))
      expect(docker(calls)).toEqual([])
      expect(urls).toEqual([])
    },
  )
  test.each(['2.35.0', 'v2.35.0', '2.40.3', '5.5.0', 'v5.6.1'])(
    'Compose %s passes the floor',
    async (found) => {
      const { capture } = fakeCapture({ 'docker compose version --short': found })
      await smoke(build(), APP, site(4000).probe, capture).result
    },
  )
  test('a version that cannot be read fails the case before the build', async () => {
    const { capture } = fakeCapture({ 'docker compose version --short': 'dev' })
    const { calls, result } = smoke(build(), APP, site(4000).probe, capture)
    await expect(result).rejects.toThrow(/2\.35\.0/)
    expect(docker(calls)).toEqual([])
  })
  test.each([
    [
      'index without a hashed module script',
      at4000('/', htmlReply('<html></html>')),
      /GET \/ .*index\.html/,
    ],
    [
      'index that is not HTML',
      at4000('/', htmlReply(INDEX, 'application/json')),
      /GET \/ .*index\.html/,
    ],
    [
      'index from the dev server',
      at4000(
        '/',
        htmlReply('<div id="root"></div><script type="module" src="/src/main.tsx"></script>'),
      ),
      /GET \/ .*no hashed module script/,
    ],
    [
      'an Angular dev index',
      at4000('/', htmlReply('<app-root></app-root><script src="main.js" type="module"></script>')),
      /GET \/ .*no hashed module script/,
    ],
    [
      'index missing',
      at4000('/', { status: 404, body: NOT_FOUND, contentType: 'application/json' }),
      /GET \/ .*404/,
    ],
    [
      'deep link 404',
      at4000(SPA_ROUTE, { status: 404, body: NOT_FOUND, contentType: 'application/json' }),
      /deep link .*404/,
    ],
    [
      'deep link serving other HTML',
      at4000(SPA_ROUTE, htmlReply(`${INDEX} `)),
      /deep link .*index\.html/,
    ],
    ['unknown API path answering HTML', at4000('/api/nope', htmlReply(INDEX)), /\/api\/nope .*404/],
    [
      'unknown API path with a non-JSON 404',
      at4000('/api/nope', { status: 404, body: '<h1>404</h1>', contentType: 'text/html' }),
      /\/api\/nope .*JSON/,
    ],
    [
      'unknown API path with another envelope',
      at4000('/api/nope', {
        status: 404,
        body: '{"message":"x"}',
        contentType: 'application/json',
      }),
      /\/api\/nope .*envelope/,
    ],
  ])('%s fails the case naming the check, with teardown', async (_name, overrides, message) => {
    const { calls, result } = smoke(
      build(),
      APP,
      site(4000, overrides).probe,
      fakeCapture().capture,
    )
    await expect(result).rejects.toThrow(message)
    expect(verbs(calls).at(-1)).toBe('down -v')
  })
  test('an Angular site: the root script is the immutable probe and /assets/ is not probed', async () => {
    const ngIndex =
      '<html><head><link rel="stylesheet" href="styles-JAGCROLU.css"></head><body><app-root></app-root><script src="main-DZ3OMSGX.js" type="module"></script></body></html>'
    const { probe, urls } = site(4000, {
      'http://127.0.0.1:4000/': htmlReply(ngIndex),
      [`http://127.0.0.1:4000${SPA_ROUTE}`]: htmlReply(ngIndex),
      'http://127.0.0.1:4000/main-DZ3OMSGX.js': {
        status: 200,
        body: 'x',
        headers: ASSET_HEADERS,
      },
    })
    const { out, log } = lines()
    const built = build()
    await runCase(
      built.loaded,
      built.c,
      tempDir(),
      APP,
      recordWithVars().runner,
      log,
      probe,
      fakeCapture().capture,
    )
    expect(urls).toContain('http://127.0.0.1:4000/main-DZ3OMSGX.js')
    expect(urls.some((u) => u.endsWith('/assets/'))).toBe(false)
    expect(out).toContain(
      'app smoke: the hashed script sits at the root, no asset directory to probe',
    )
  })
  test('public/ of an Angular build passes', async () => {
    const listing =
      '/app/public\n/app/public/index.html\n/app/public/main-DZ3OMSGX.js\n/app/public/i18n/en.json'
    const { capture } = fakeCapture({ 'find /app/public': listing })
    await smoke(build(), APP, site(4000).probe, capture).result
  })
  test.each([
    ['source files', '/app/public/index.html\n/app/public/src\n/app/public/src/main.tsx'],
    ['a dotenv file', `/app/public/index.html\n${DOTFILE}`],
    ['a source map', '/app/public/index.html\n/app/public/assets/index-AbC12345.js.map'],
    ['nothing', ''],
  ])('public/ with %s fails the case', async (_name, listing) => {
    const { capture } = fakeCapture({ 'find /app/public': listing })
    const { calls, result } = smoke(build(), APP, site(4000).probe, capture)
    await expect(result).rejects.toThrow(/public\//)
    expect(verbs(calls).at(-1)).toBe('down -v')
  })
  test('runs the frontend e2e against the server port before the teardown, and only with --e2e', async () => {
    const withE2e = smoke(build(true), E2E, site(4000).probe, fakeCapture().capture)
    await withE2e.result
    // runPackages runs the dev-flow e2e first (no E2E_BASE_URL); the container run is the other.
    expect(e2eCalls(withE2e.calls)).toHaveLength(2)
    const against = againstApp(withE2e.calls)
    expect(against.map((x) => x.vars?.E2E_BASE_URL)).toEqual(['http://127.0.0.1:4000'])
    const order = withE2e.calls.map((x) => x)
    const down = order.findIndex((x) => x.line.includes(' down '))
    const up = order.findIndex((x) => x.line.includes(' up '))
    const ran = order.indexOf(against[0] as Call)
    expect(up).toBeLessThan(ran)
    expect(ran).toBeLessThan(down)
    const without = smoke(build(true), APP, site(4000).probe, fakeCapture().capture)
    await without.result
    expect(e2eCalls(without.calls)).toEqual([])
  })
  test('a failing e2e fails the case and the teardown still runs', async () => {
    const { calls, result } = smoke(
      build(true),
      E2E,
      site(4000).probe,
      fakeCapture().capture,
      (line, vars) => line === 'bun ./ok.ts e2e' && vars?.E2E_BASE_URL !== undefined,
    )
    await expect(result).rejects.toThrow('boom bun ./ok.ts e2e')
    expect(verbs(calls).at(-1)).toBe('down -v')
  })
})

describe('app smoke, split', () => {
  const build = (e2e = false) => stackCatalog({ frontend: 'mini-spa', deploy: 'split', e2e })
  test('probes the server, then the SPA and the proxy through the frontend port, and checks the user', async () => {
    const { probe, urls } = site(5173)
    const { capture, asked } = fakeCapture()
    const { calls, result } = smoke(build(), APP, probe, capture)
    await result
    expect(urls).toEqual([
      'http://127.0.0.1:4000/api/health',
      'http://127.0.0.1:5173/api/health',
      'http://127.0.0.1:5173/',
      `http://127.0.0.1:5173${SPA_ROUTE}`,
      'http://127.0.0.1:5173/api/nope',
      `http://127.0.0.1:5173${ASSET}`,
      `http://127.0.0.1:5173${DOTFILE_PATH}`,
      `http://127.0.0.1:5173${TRAVERSAL_PATH}`,
      'http://127.0.0.1:5173/assets/',
    ])
    expect(asked).toEqual(['docker compose --profile app exec -T frontend id -u'])
    expect(verbs(calls)).toEqual(['up --build --wait', 'down -v'])
  })
  test('does not check the Compose floor', async () => {
    const { capture, asked } = fakeCapture({ 'docker compose version --short': '2.1.0' })
    await smoke(build(), APP, site(5173).probe, capture).result
    expect(asked.some((line) => line.includes('version'))).toBe(false)
  })
  test.each([
    ['root', '0'],
    ['unreadable', 'oops'],
  ])('a frontend container whose user is %s fails the case', async (_name, uid) => {
    const { calls, result } = smoke(
      build(),
      APP,
      site(5173).probe,
      fakeCapture({ 'id -u': uid }).capture,
    )
    await expect(result).rejects.toThrow(/non-root/)
    expect(verbs(calls).at(-1)).toBe('down -v')
  })
  test('the proxy not answering fails naming the check', async () => {
    const probe = site(5173, {
      'http://127.0.0.1:5173/api/health': new Error('connection refused'),
    }).probe
    // The wait retries for 60 s; a clock that jumps 20 s per reading makes that instant.
    let clock = 0
    const realNow = Date.now
    const realSetTimeout = globalThis.setTimeout
    Date.now = () => (clock += 20_000)
    globalThis.setTimeout = ((fn: () => void) => realSetTimeout(fn, 0)) as typeof setTimeout
    try {
      const { calls, result } = smoke(build(), APP, probe, fakeCapture().capture)
      await expect(result).rejects.toThrow(/5173\/api\/health.*connection refused/)
      expect(verbs(calls).at(-1)).toBe('down -v')
    } finally {
      Date.now = realNow
      globalThis.setTimeout = realSetTimeout
    }
  })
  test('an index the proxy answers with a 404 fails the case', async () => {
    const reply: ProbeResult = { status: 404, body: '', contentType: 'text/html' }
    const probe = site(5173, { 'http://127.0.0.1:5173/': reply }).probe
    await expect(smoke(build(), APP, probe, fakeCapture().capture).result).rejects.toThrow(
      /GET \/ .*404/,
    )
  })
  test('runs the e2e against the frontend port', async () => {
    const { calls, result } = smoke(build(true), E2E, site(5173).probe, fakeCapture().capture)
    await result
    expect(againstApp(calls).map((x) => x.vars?.E2E_BASE_URL)).toEqual(['http://127.0.0.1:5173'])
  })
})

// A fake site that lacks one security behaviour fails the case naming the check, in both modes.
const omit = (headers: Record<string, string>, name: string) =>
  Object.fromEntries(Object.entries(headers).filter(([key]) => key !== name))
const page = (headers: Record<string, string>): ProbeResult => ({
  status: 200,
  body: INDEX,
  contentType: 'text/html',
  headers,
})
const FAKE_SITES: Array<[string, (base: string) => Record<string, Reply>, RegExp]> = [
  [
    'no CSP on index.html',
    (b) => ({ [`${b}/`]: page(omit(PAGE_HEADERS, 'content-security-policy')) }),
    /GET [/] .*Content-Security-Policy/,
  ],
  [
    'a CSP without default-src on index.html',
    (b) => ({ [`${b}/`]: page({ ...PAGE_HEADERS, 'content-security-policy': 'img-src *' }) }),
    /GET [/] .*default-src/,
  ],
  [
    'no nosniff on index.html',
    (b) => ({ [`${b}/`]: page(omit(PAGE_HEADERS, 'x-content-type-options')) }),
    /GET [/] .*nosniff/,
  ],
  [
    'no X-Frame-Options on index.html',
    (b) => ({ [`${b}/`]: page(omit(PAGE_HEADERS, 'x-frame-options')) }),
    /GET [/] .*x-frame-options/,
  ],
  [
    'no HSTS on index.html',
    (b) => ({ [`${b}/`]: page(omit(PAGE_HEADERS, 'strict-transport-security')) }),
    /GET [/] .*strict-transport-security/,
  ],
  [
    'no Referrer-Policy on index.html',
    (b) => ({ [`${b}/`]: page(omit(PAGE_HEADERS, 'referrer-policy')) }),
    /GET [/] .*referrer-policy/,
  ],
  [
    'a cacheable index.html',
    (b) => ({ [`${b}/`]: page({ ...PAGE_HEADERS, 'cache-control': 'public, max-age=3600' }) }),
    /GET [/] .*no-cache/,
  ],
  [
    'no CSP on a deep link',
    (b) => ({ [`${b}${SPA_ROUTE}`]: page(omit(PAGE_HEADERS, 'content-security-policy')) }),
    /deep link .*Content-Security-Policy/,
  ],
  [
    'no CSP on an asset',
    (b) => ({
      [`${b}${ASSET}`]: {
        status: 200,
        body: 'x',
        headers: omit(ASSET_HEADERS, 'content-security-policy'),
      },
    }),
    /hashed asset .*Content-Security-Policy/,
  ],
  [
    'a mutable asset',
    (b) => ({
      [`${b}${ASSET}`]: {
        status: 200,
        body: 'x',
        headers: { ...GOOD_HEADERS, 'cache-control': 'no-cache' },
      },
    }),
    /hashed asset .*immutable/,
  ],
  [
    'a served dotfile',
    (b) => ({ [`${b}${DOTFILE_PATH}`]: page(PAGE_HEADERS) }),
    /dotfile .*status 200/,
  ],
  [
    'a traversal answered with the shell',
    (b) => ({ [`${b}${TRAVERSAL_PATH}`]: page(PAGE_HEADERS) }),
    /traversal .*status 200/,
  ],
  [
    'a listed assets directory',
    (b) => ({
      [`${b}/assets/`]: { status: 200, body: '<pre>index.js</pre>', contentType: 'text/html' },
    }),
    /script directory .*status 200/,
  ],
  [
    'an assets directory answered with the shell',
    (b) => ({ [`${b}/assets/`]: { status: 404, body: INDEX } }),
    /script directory .*SPA shell/,
  ],
]
describe('app smoke, the edge security behaviour', () => {
  test.each(FAKE_SITES)(
    'single: %s fails the case naming the check',
    async (_name, overrides, message) => {
      const base = 'http://127.0.0.1:4000'
      const { calls, result } = smoke(
        stackCatalog({ frontend: 'mini-spa' }),
        APP,
        site(4000, overrides(base)).probe,
        fakeCapture().capture,
      )
      await expect(result).rejects.toThrow(message)
      expect(verbs(calls).at(-1)).toBe('down -v')
    },
  )
  test.each(FAKE_SITES)(
    'split: %s fails the case naming the check',
    async (_name, overrides, message) => {
      const base = 'http://127.0.0.1:5173'
      const { calls, result } = smoke(
        stackCatalog({ frontend: 'mini-spa', deploy: 'split' }),
        APP,
        site(5173, overrides(base)).probe,
        fakeCapture().capture,
      )
      await expect(result).rejects.toThrow(message)
      expect(verbs(calls).at(-1)).toBe('down -v')
    },
  )
  test('a probe that reports no headers fails the headers check', async () => {
    const bare: ProbeResult = { status: 200, body: INDEX, contentType: 'text/html' }
    const probe = site(5173, { 'http://127.0.0.1:5173/': bare }).probe
    const built = stackCatalog({ frontend: 'mini-spa', deploy: 'split' })
    await expect(smoke(built, APP, probe, fakeCapture().capture).result).rejects.toThrow(
      /Content-Security-Policy/,
    )
  })
  test('the traversal probe survives URL normalisation', () => {
    expect(new URL(`http://h${TRAVERSAL_PATH}`).pathname).toBe(TRAVERSAL_PATH)
  })
})

describe('app smoke, a Next frontend (not an SPA)', () => {
  const FRONT = 'http://127.0.0.1:3000/'
  const answers =
    (urls: string[]): Probe =>
    async (url) => {
      urls.push(url)
      return { status: 200, body: '' }
    }
  const noCapture: Capture = () => {
    throw new Error('nothing to capture')
  }

  test('probes the server, then the frontend port, with no SPA checks and no capture', async () => {
    const built = stackCatalog({ frontend: 'mini-ui', deploy: 'split', e2e: true })
    const urls: string[] = []
    const { calls, result } = smoke(built, APP, answers(urls), noCapture)
    await result
    expect(urls).toEqual(['http://127.0.0.1:4000/api/health', FRONT])
    expect(verbs(calls)).toEqual(['up --build --wait', 'down -v'])
    expect(againstApp(calls)).toEqual([])
  })

  test('runs the frontend e2e against its port before the teardown, and only with --e2e', async () => {
    const built = stackCatalog({ frontend: 'mini-ui', deploy: 'split', e2e: true })
    const { calls, result } = smoke(built, E2E, answers([]), noCapture)
    await result
    expect(againstApp(calls).map((x) => x.vars?.E2E_BASE_URL)).toEqual(['http://127.0.0.1:3000'])
    const at = (match: (x: Call) => boolean) => calls.findIndex(match)
    const ran = at((x) => x.vars?.E2E_BASE_URL !== undefined)
    expect(ran).toBeGreaterThan(at((x) => x.line.endsWith('up --build --wait')))
    expect(ran).toBeLessThan(at((x) => x.line.endsWith('down -v')))
  })

  test('a frontend that does not answer fails the case and the teardown still runs', async () => {
    const built = stackCatalog({ frontend: 'mini-ui', deploy: 'split', e2e: true })
    const probe: Probe = async (url) => {
      if (url === FRONT) throw new Error('connection refused')
      return { status: 200, body: '' }
    }
    const rec = recordWithVars()
    // The clock jumps 20 s per reading, as in the server probe test, so the 60 s wait ends fast.
    let clock = 0
    const realNow = Date.now
    const realSetTimeout = globalThis.setTimeout
    Date.now = () => (clock += 20_000)
    globalThis.setTimeout = ((fn: () => void) => realSetTimeout(fn, 0)) as typeof setTimeout
    try {
      await expect(
        runCase(built.loaded, built.c, tempDir(), E2E, rec.runner, lines().log, probe, noCapture),
      ).rejects.toThrow(/3000/)
    } finally {
      Date.now = realNow
      globalThis.setTimeout = realSetTimeout
    }
    expect(againstApp(rec.calls)).toEqual([])
    expect(verbs(rec.calls).at(-1)).toBe('down -v')
  })

  test('a failing e2e fails the case and the teardown still runs', async () => {
    const built = stackCatalog({ frontend: 'mini-ui', deploy: 'split', e2e: true })
    const { calls, result } = smoke(
      built,
      E2E,
      answers([]),
      noCapture,
      (_line, vars) => vars?.E2E_BASE_URL !== undefined,
    )
    await expect(result).rejects.toThrow('boom bun ./ok.ts e2e')
    expect(verbs(calls).at(-1)).toBe('down -v')
  })
})

// A plan that holds an SDK (ADR 0020 N4): the images carry its build, so the smoke asks for the
// loader and the frame on the address the API answers on, the frontend's proxy in split.
describe('app smoke, a plan with an SDK', () => {
  // The fixture's SDK has no version; the smoke reads the major from the generated package.json.
  const withSdk = (deploy?: string, version = '2.3.0') => {
    const root = copyFixture('catalog')
    const cases = path.join(root, 'frontend/mini-spa/tests/cases.yaml')
    const extra = `    withApp: true\n    sdk: sdk-x=sdk/mini-sdk\n${deploy ? `    deploy: ${deploy}\n` : ''}`
    writeFileSync(
      cases,
      readFileSync(cases, 'utf8').replace('stack: mini-spa\n', (m) => m + extra),
    )
    const manifest = path.join(root, 'sdk/mini-sdk/base/package.json')
    writeFileSync(
      manifest,
      readFileSync(manifest, 'utf8').replace(
        '"__PROJECT_NAME__-sdk"',
        `"__PROJECT_NAME__-sdk", "version": "${version}"`,
      ),
    )
    const loaded = loadCatalog(root)
    const found = listCases(loaded).find((c) => c.id === 'frontend/mini-spa/default')
    if (!found?.withApp || found.sdk === null) throw new Error('fixture case lost its sdk')
    return { loaded, c: found }
  }
  const LOADER = (at: number, major = 2) =>
    `http://127.0.0.1:${String(at)}/api/sdk/dist/v${String(major)}/loader.js`
  const SHEET = (at: number, major = 2) =>
    `http://127.0.0.1:${String(at)}/api/sdk/dist/v${String(major)}/frame.css`
  const FRAME = (at: number, major = 2) =>
    `http://127.0.0.1:${String(at)}/api/sdk/frame/v${String(major)}?k=`
  const loaderReply: ProbeResult = {
    status: 200,
    body: '(function(){})()',
    contentType: 'text/javascript; charset=utf-8',
    headers: { 'access-control-allow-origin': '*' },
  }
  const sheetReply: ProbeResult = {
    status: 200,
    body: ':root{}',
    contentType: 'text/css; charset=utf-8',
    headers: {},
  }
  const frameReply: ProbeResult = {
    status: 200,
    body: '<!doctype html>',
    contentType: 'text/html; charset=utf-8',
    headers: {
      'content-security-policy':
        "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  }
  // The fake site answers the SDK's three addresses unless the test overrides them.
  const sdkSite = (at: number, overrides: Record<string, Reply> = {}) => {
    const inner = site(at, overrides)
    const probe: Probe = async (url) => {
      inner.urls.push(url)
      if (url in overrides) {
        const found = overrides[url]
        if (found instanceof Error) throw found
        if (found !== undefined) return found
      }
      if (/\/api\/sdk\/dist\/v\d+\/loader\.js$/.test(url)) return loaderReply
      if (/\/api\/sdk\/dist\/v\d+\/frame\.css$/.test(url)) return sheetReply
      if (/\/api\/sdk\/frame\/v\d+\?k=/.test(url)) return frameReply
      return inner.probe(url)
    }
    return { probe, urls: inner.urls }
  }
  const sdkUrls = (urls: string[]) => urls.filter((u) => u.includes('/api/sdk/'))

  test('single: asks the server port for the loader, the frame sheet and the frame with a key nobody holds', async () => {
    const { probe, urls } = sdkSite(4000)
    await smoke(withSdk(), APP, probe, fakeCapture().capture).result
    const asked = sdkUrls(urls)
    expect(asked).toHaveLength(3)
    expect(asked[0]).toBe(LOADER(4000))
    expect(asked[1]).toBe(SHEET(4000))
    expect(asked[2]?.startsWith(FRAME(4000))).toBe(true)
    expect(asked[2]).not.toBe(FRAME(4000))
  })

  test('split: all three addresses go through the frontend port', async () => {
    const { probe, urls } = sdkSite(5173)
    await smoke(withSdk('split'), APP, probe, fakeCapture().capture).result
    expect(sdkUrls(urls).map((u) => new URL(u).port)).toEqual(['5173', '5173', '5173'])
  })

  test('the major is the generated package version, not a constant', async () => {
    const { probe, urls } = sdkSite(4000)
    await smoke(withSdk(undefined, '7.0.1'), APP, probe, fakeCapture().capture).result
    const asked = sdkUrls(urls)
    expect(asked[0]).toBe(LOADER(4000, 7))
    expect(asked[1]).toBe(SHEET(4000, 7))
    expect(asked[2]?.startsWith(FRAME(4000, 7))).toBe(true)
  })

  test('a plan without an SDK asks for none of them', async () => {
    const { probe, urls } = site(4000)
    await smoke(stackCatalog({ frontend: 'mini-spa' }), APP, probe, fakeCapture().capture).result
    expect(sdkUrls(urls)).toEqual([])
  })

  test.each([
    ['status', { ...loaderReply, status: 404 }, /loader.*status 404/],
    [
      'content type',
      { ...loaderReply, contentType: 'text/html' },
      /loader.*content type text\/html.*JavaScript/,
    ],
    ['allow-origin', { ...loaderReply, headers: {} }, /loader.*Access-Control-Allow-Origin/],
  ])(
    'a loader with the wrong %s fails naming the check, and the teardown runs',
    async (_n, bad, message) => {
      const { probe } = sdkSite(4000, { [LOADER(4000)]: bad })
      const { calls, result } = smoke(withSdk(), APP, probe, fakeCapture().capture)
      await expect(result).rejects.toThrow(message)
      expect(verbs(calls).at(-1)).toBe('down -v')
    },
  )

  test.each([
    ['status', { ...sheetReply, status: 404 }, /sheet.*status 404/],
    [
      'content type',
      { ...sheetReply, contentType: 'text/html' },
      /sheet.*content type text\/html.*stylesheet/,
    ],
  ])('a frame sheet with the wrong %s fails naming the check', async (_n, bad, message) => {
    const { probe } = sdkSite(4000, { [SHEET(4000)]: bad })
    await expect(smoke(withSdk(), APP, probe, fakeCapture().capture).result).rejects.toThrow(
      message,
    )
  })

  test.each([
    ['status', { ...frameReply, status: 404 }, /frame.*status 404/],
    [
      'style-src',
      {
        ...frameReply,
        headers: { 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" },
      },
      /frame.*style-src 'self'/,
    ],
    [
      'frame-ancestors',
      { ...frameReply, headers: { 'content-security-policy': "default-src 'none'" } },
      /frame.*frame-ancestors 'none'/,
    ],
    [
      'a second policy added by a proxy',
      {
        ...frameReply,
        headers: {
          'content-security-policy': `${frameReply.headers?.['content-security-policy']}, default-src 'self'`,
        },
      },
      /frame.*another Content-Security-Policy/,
    ],
    [
      'an X-Frame-Options header',
      {
        ...frameReply,
        headers: { ...frameReply.headers, 'x-frame-options': 'SAMEORIGIN' },
      },
      /frame.*X-Frame-Options/,
    ],
  ])('a frame with the wrong %s fails naming the check', async (_n, bad, message) => {
    const { probe } = sdkSite(4000, {})
    const wrapped: Probe = async (url) => (url.includes('/api/sdk/frame/') ? bad : probe(url))
    await expect(smoke(withSdk(), APP, wrapped, fakeCapture().capture).result).rejects.toThrow(
      message,
    )
  })

  test('an SDK package without a readable version fails before the build', async () => {
    const built = withSdk(undefined, 'next')
    const { calls, result } = smoke(built, APP, sdkSite(4000).probe, fakeCapture().capture)
    await expect(result).rejects.toThrow(/sdk-x.*version.*package\.json/)
    expect(docker(calls)).toEqual([])
  })
})

// ADR 0023 P8: every e2e suite of a case after the first runs on its own API port.
describe('runCase gives each e2e suite after the first its own E2E_API_PORT', () => {
  const E2E_ONLY: Options = { ...OFF, e2e: true }
  const suites = (calls: Call[]) =>
    calls.filter((c) => c.line.endsWith('testE2e') || c.line.endsWith(' e2e'))
  const twoFrontends = () => {
    const root = copyFixture('catalog')
    const file = path.join(root, 'frontend/mini-site/tests/cases.yaml')
    writeFileSync(
      file,
      readFileSync(file, 'utf8') +
        [
          '  - name: two',
          '    stack: mini-site-fn',
          '    frontends: ["site=frontend/mini-site", "admin=frontend/mini-site"]',
          '',
        ].join('\n'),
    )
    const own = loadCatalog(root)
    return { own, c: listCases(own).find((x) => x.id === 'frontend/mini-site/two')! }
  }

  test('two frontends: the first suite has the variable unset, the second the API port plus 11', async () => {
    const { own, c } = twoFrontends()
    const { calls, runner } = recordWithVars()
    const { out, log } = lines()
    await runCase(own, c, tempDir(), E2E_ONLY, runner, log)
    const run = suites(calls)
    expect(run).toHaveLength(2)
    expect(run[0]?.vars?.E2E_API_PORT).toBeUndefined()
    // serverless/mini-fn serves on 8788.
    expect(run[1]?.vars?.E2E_API_PORT).toBe('8799')
    expect(out.some((m) => m.includes('8799') && m.includes('admin'))).toBe(true)
    expect(out.some((m) => m.includes('E2E_API_PORT') && m.includes('site'))).toBe(false)
  })

  test('a frontend and the sdk suite beside the Worker: the sdk suite is the second', async () => {
    const { calls, runner } = recordWithVars()
    await runCase(catalog, find('sdk/mini-sdk/fn'), tempDir(), E2E_ONLY, runner, lines().log)
    const run = suites(calls)
    expect(run.map((c) => c.line)).toEqual(['bun ./ok.ts testE2e', 'bun ./ok.ts e2e'])
    expect(run[0]?.vars?.E2E_API_PORT).toBeUndefined()
    expect(run[1]?.vars?.E2E_API_PORT).toBe('8799')
  })

  test('a single suite runs with the variable unset', async () => {
    const { calls, runner } = recordWithVars()
    await runCase(
      catalog,
      find('frontend/mini-site/default'),
      tempDir(),
      E2E_ONLY,
      runner,
      lines().log,
    )
    const run = suites(calls)
    expect(run).toHaveLength(1)
    expect(run[0]?.vars?.E2E_API_PORT).toBeUndefined()
  })

  test('without --e2e no suite runs and none gets a port', async () => {
    const { own, c } = twoFrontends()
    const { calls, runner } = recordWithVars()
    await runCase(own, c, tempDir(), OFF, runner, lines().log)
    expect(suites(calls)).toEqual([])
    expect(calls.every((x) => x.vars?.E2E_API_PORT === undefined)).toBe(true)
  })
})
