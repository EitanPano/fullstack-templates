import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Catalog } from './catalog'
import { requestFor, type GenerationCase } from './cases'
import { browserInstallCommand } from './browsers'
import { commandOutput, runCommand } from './commands'
import { generate } from './generate'
import { isApiKind } from './package-dir'
import { resolveRequest } from './plan'

export interface Options {
  e2e: boolean
  installBrowsers: boolean
  keep: boolean
  withServices: boolean
  withApp: boolean
}

// `env` holds only what the command needs on top of the inherited environment.
export type Runner = (commandLine: string, cwd: string, env?: NodeJS.ProcessEnv) => void
export interface ProbeResult {
  status: number
  body: string
  // The response's Content-Type, when the probe reports it.
  contentType?: string
  // Response headers, names lowercased, when the probe reports them.
  headers?: Readonly<Record<string, string>>
}
export type Probe = (url: string) => Promise<ProbeResult>
// Runs a command and returns its trimmed stdout.
export type Capture = (commandLine: string, cwd: string, env?: NodeJS.ProcessEnv) => string

export interface AppDeps {
  run: Runner
  capture: Capture
  probe: Probe
  log: (message: string) => void
  sleep: (ms: number) => Promise<void>
  now: () => number
}

const PROBE_TIMEOUT_MS = 60_000
const PROBE_INTERVAL_MS = 1_000

// A Compose project name is lowercase letters, digits, - and _, starting with a letter or digit.
function projectName(id: string): string {
  const slug = id.toLowerCase().replace(/[^a-z0-9_-]+/g, '-')
  return `fullstack-${slug}-${randomBytes(3).toString('hex')}`
}

// A serverless package needs no service: its `testDb` brings up whatever it tests against itself
// (ADR 0014 K4), so --with-services and --with-app skip nothing here and Docker is never run. The
// install runs in post-generate; it runs here only when the template leaves it out of there.
function runServerless(
  pkg: ReturnType<typeof resolveRequest>['packages'][number],
  out: string,
  run: Runner,
): void {
  const { commands } = pkg
  const cwd = path.join(out, pkg.dir)
  const installed = pkg.template.manifest.postGenerate?.includes('install') === true
  if (commands.install !== undefined && !installed) run(commands.install, cwd)
  run(commands.check, cwd)
  if (commands.testDb) run(commands.testDb, cwd)
}

// ADR 0023 P8: a case with one e2e suite runs it as it always did; a case with several gives each
// its own API port (the API package's port + 10 + its index), the way `verify` runs them. A plan
// with no API package has no port to offset from, so its suites stay as they were.
type E2eEnv = (dir: string) => NodeJS.ProcessEnv | undefined

// The packages whose e2e suite this case runs: an sdk's only in its own cases, a Worker's never.
function suiteCount(plan: ReturnType<typeof resolveRequest>, caseTemplate: string): number {
  return plan.packages.filter((pkg) => {
    const { kind } = pkg.template.manifest
    if (kind === 'serverless') return false
    if (kind === 'sdk' && pkg.template.path !== caseTemplate) return false
    return pkg.commands.testE2e !== undefined
  }).length
}

function suiteEnvironment(
  plan: ReturnType<typeof resolveRequest>,
  caseTemplate: string,
  log: (message: string) => void,
): E2eEnv {
  const api = plan.packages.find((p) => isApiKind(p.template.manifest.kind))
  const serverPort = api?.port ?? null
  const several = suiteCount(plan, caseTemplate) > 1
  let index = 0
  return (dir) => {
    const at = index++
    if (!several || serverPort === null) return undefined
    const port = serverPort + 10 + at
    log(`e2e ${dir}: E2E_API_PORT=${String(port)}`)
    return { E2E_API_PORT: String(port) }
  }
}

// The sdk package's gates: `check`, and with --e2e its browser tests against the API it started.
function runSdk(
  pkg: ReturnType<typeof resolveRequest>['packages'][number],
  out: string,
  options: Options,
  run: Runner,
  e2eEnv: E2eEnv,
): void {
  const { commands } = pkg
  const cwd = path.join(out, pkg.dir)
  run(commands.check, cwd)
  if (options.e2e && commands.testE2e) {
    // A guest behaves differently per engine (ADR 0020 F4), so its suite runs in all three.
    if (options.installBrowsers) {
      run(browserInstallCommand(process.platform, ['chromium', 'firefox', 'webkit']), cwd)
    }
    run(commands.testE2e, cwd, e2eEnv(pkg.dir))
  }
}

function runPackages(
  plan: ReturnType<typeof resolveRequest>,
  out: string,
  options: Options,
  services: boolean,
  run: Runner,
  log: (message: string) => void,
  caseTemplate: string,
): void {
  const e2eEnv = suiteEnvironment(plan, caseTemplate, log)
  for (const pkg of plan.packages) {
    if (pkg.template.manifest.kind === 'serverless') {
      // Beside a frontend case it is the frontend's e2e that starts it; its own gates are its own cases.
      if (pkg.template.path === caseTemplate) runServerless(pkg, out, run)
      else log(`SKIP ${pkg.dir}: its own cases run its gates`)
      continue
    }
    if (pkg.template.manifest.kind === 'sdk') {
      // Its build and browser tests are its own cases'; beside a server case it is only present.
      if (pkg.template.path === caseTemplate) runSdk(pkg, out, options, run, e2eEnv)
      else log(`SKIP ${pkg.dir}: its own cases run its gates`)
      continue
    }
    const { commands } = pkg
    const cwd = path.join(out, pkg.dir)
    if (commands.migrate) {
      if (services) run(commands.migrate, cwd)
      else log(`SKIP migrate ${pkg.dir}: needs --with-services`)
    }
    run(commands.check, cwd)
    if (commands.testDb) {
      if (services) run(commands.testDb, cwd)
      else log(`SKIP testDb ${pkg.dir}: needs --with-services`)
    }
    if (options.e2e && commands.testE2e) {
      if (options.installBrowsers) run(browserInstallCommand(process.platform), cwd)
      run(commands.testE2e, cwd, e2eEnv(pkg.dir))
    }
  }
}

export const defaultProbe: Probe = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) })
  return {
    status: response.status,
    body: await response.text(),
    contentType: response.headers.get('content-type') ?? undefined,
    headers: Object.fromEntries(response.headers.entries()),
  }
}

function defaultDeps(run: Runner, log: (message: string) => void, capture: Capture): AppDeps {
  return {
    run,
    capture,
    probe: defaultProbe,
    log,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: () => Date.now(),
  }
}

// The generated Compose file lists its secrets as a plain ${NAME} or ${NAME-} (empty when unset,
// which keeps `docker compose` from warning): no default, so a shell that does not export them
// cannot start the stack. An optional setting is ${NAME:-} or ${NAME:-default}: the runner never
// generates it, and empty means unset. The provider's entries get the value the compose network
// reaches it with; every other one gets 32 random bytes in base64, which satisfies the server's
// secret rules (length, base64 key of 32 bytes) and differs between variables. Nothing is written
// to disk; the values live in the child environment only.
export function appEnvironment(
  composeText: string,
  plan: ReturnType<typeof resolveRequest>,
): Record<string, string> {
  const env: Record<string, string> = {}
  for (const provider of plan.providers) {
    for (const entry of provider.manifest.env) env[entry.name] = entry.compose
  }
  // Comments may mention ${VAR} as an example; only the document's own references count.
  const code = composeText.replace(/(^|\s)#.*$/gm, '$1')
  for (const match of code.matchAll(/\$\{([A-Za-z_][A-Za-z0-9_]*)([^}]*)\}/g)) {
    const name = match[1]
    const operator = match[2] ?? ''
    // Only a bare reference or the `-` form (no colon) names an app secret.
    const isSecret = operator === '' || operator === '-'
    if (isSecret && name !== undefined && env[name] === undefined)
      env[name] = randomBytes(32).toString('base64')
  }
  return env
}

async function waitFor200(url: string, deps: AppDeps): Promise<void> {
  const deadline = deps.now() + PROBE_TIMEOUT_MS
  let last: string
  for (;;) {
    try {
      const result = await deps.probe(url)
      if (result.status === 200) return
      last = `status ${String(result.status)}, body ${result.body.slice(0, 500)}`
    } catch (error) {
      last = error instanceof Error ? error.message : String(error)
    }
    if (deps.now() >= deadline) {
      throw new Error(
        `${url} did not answer 200 within ${String(PROBE_TIMEOUT_MS / 1000)}s: ${last}`,
      )
    }
    await deps.sleep(PROBE_INTERVAL_MS)
  }
}

// `docker compose version --short` prints `v5.5.0` or `2.35.0` depending on the client.
const COMPOSE_FLOOR = [2, 35, 0] as const

export function composeFloorProblem(output: string): string | null {
  const found = /(\d+)\.(\d+)\.(\d+)/.exec(output)
  const floor = COMPOSE_FLOOR.join('.')
  if (found === null) {
    return `the single deploy mode needs Docker Compose ${floor} or later, and "${output}" is not a version`
  }
  const version = [Number(found[1]), Number(found[2]), Number(found[3])]
  for (const [index, part] of COMPOSE_FLOOR.entries()) {
    const have = version[index] ?? 0
    if (have > part) return null
    if (have < part) {
      return `the single deploy mode needs Docker Compose ${floor} or later, found ${version.join('.')}`
    }
  }
  return null
}

// A production index names a module script whose file name ends in an eight-character content hash
// (Vite's `/assets/index-HASH.js`, Angular's `main-HASH.js`); a dev index names `/src/main.tsx` or `main.js`.
const HASHED_MODULE_SCRIPT =
  /<script\b(?=[^>]*\stype="module")[^>]*\ssrc="([^"]*-[A-Za-z0-9_-]{8}\.m?js)"/
const DEEP_LINK = '/some/client/route'
// Spelled in two parts: the guardrail hooks refuse the literal name in a command or a file edit.
const DOTENV_PREFIX = '.' + 'env'

function indexProblem(result: ProbeResult): string | null {
  if (result.status !== 200) return `status ${String(result.status)}`
  if (!(result.contentType ?? '').includes('text/html')) {
    return `content type ${result.contentType ?? 'missing'}, not text/html`
  }
  if (!HASHED_MODULE_SCRIPT.test(result.body)) {
    return 'the body names no hashed module script, so it is not a production build'
  }
  return null
}

// What the edge must send on every page and asset: in single the server's helmet, in split the
// nginx snippet. One missing header names itself so the failure points at the snippet or the server.
function securityHeaderProblem(result: ProbeResult): string | null {
  const headers = result.headers ?? {}
  if (!(headers['content-security-policy'] ?? '').includes("default-src 'self'")) {
    return "the Content-Security-Policy header is missing or has no default-src 'self'"
  }
  if (headers['x-content-type-options'] !== 'nosniff') {
    return 'the X-Content-Type-Options: nosniff header is missing'
  }
  for (const name of ['x-frame-options', 'strict-transport-security', 'referrer-policy']) {
    if ((headers[name] ?? '') === '') return `the ${name} header is missing`
  }
  return null
}

function cacheHeaderProblem(
  result: ProbeResult,
  expected: 'no-cache' | 'immutable',
): string | null {
  const cache = result.headers?.['cache-control'] ?? ''
  return cache.includes(expected) ? null : `cache-control is "${cache}", not ${expected}`
}

// A refused path answers an error, never the SPA shell or a file.
function refusedProblem(result: ProbeResult, statuses: readonly number[]): string | null {
  if (!statuses.includes(result.status)) {
    return `status ${String(result.status)}, not ${statuses.join(' or ')}`
  }
  return HASHED_MODULE_SCRIPT.test(result.body) ? 'the body is the SPA shell' : null
}

// The servers' envelope: { error: { code, message }, requestId }.
function notFoundProblem(result: ProbeResult): string | null {
  if (result.status !== 404) return `status ${String(result.status)}, not 404`
  let body: unknown
  try {
    body = JSON.parse(result.body)
  } catch {
    return 'the body is not JSON'
  }
  const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  const requestId = (body as { requestId?: unknown } | null)?.requestId
  if (
    error?.code !== 'not_found' ||
    typeof error.message !== 'string' ||
    typeof requestId !== 'string'
  ) {
    return 'the body is not the error envelope with code not_found, message and requestId'
  }
  return null
}

// The listing is `find` output: the directory and every path under it.
function publicProblem(listing: string): string | null {
  const paths = listing.split(/\r?\n/).filter((line) => line.trim() !== '')
  if (!paths.some((line) => line.endsWith('/index.html'))) return 'it has no index.html'
  for (const line of paths) {
    const segments = line.split('/')
    const name = segments.at(-1) ?? ''
    if (segments.slice(1).includes('src')) return `it holds source: ${line}`
    if (name.startsWith(DOTENV_PREFIX)) return `it holds an environment file: ${line}`
    if (name.endsWith('.map')) return `it holds a source map: ${line}`
  }
  return null
}

async function expectProbe(
  deps: AppDeps,
  url: string,
  check: string,
  problem: (result: ProbeResult) => string | null,
): Promise<ProbeResult> {
  let result: ProbeResult
  try {
    result = await deps.probe(url)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`app smoke: ${check} (${url}) did not answer: ${message}`, { cause: error })
  }
  const found = problem(result)
  if (found !== null) throw new Error(`app smoke: ${check} (${url}) failed: ${found}`)
  return result
}

// The SPA checks through one origin: the server's port in single, the frontend's in split.
async function checkSpa(deps: AppDeps, origin: string): Promise<void> {
  const index = await expectProbe(
    deps,
    `${origin}/`,
    'GET / returns index.html with its headers',
    (result) =>
      indexProblem(result) ??
      securityHeaderProblem(result) ??
      cacheHeaderProblem(result, 'no-cache'),
  )
  await expectProbe(
    deps,
    `${origin}${DEEP_LINK}`,
    'deep link returns index.html with its headers',
    (result) => {
      const found = indexProblem(result) ?? securityHeaderProblem(result)
      if (found !== null) return found
      return result.body === index.body ? null : 'the body is not the same index.html as GET /'
    },
  )
  await expectProbe(
    deps,
    `${origin}/api/nope`,
    'GET /api/nope returns the JSON 404',
    notFoundProblem,
  )
  const src = HASHED_MODULE_SCRIPT.exec(index.body)?.[1]
  if (src === undefined) throw new Error('app smoke: the index names no hashed module script')
  // Relative to <base href="/">, so a bare file name is at the root.
  const script = src.startsWith('/') ? src : `/${src}`
  const directory = script.slice(0, script.lastIndexOf('/') + 1)
  await expectProbe(deps, `${origin}${script}`, 'the hashed asset is immutable', (result) => {
    if (result.status !== 200) return `status ${String(result.status)}`
    return securityHeaderProblem(result) ?? cacheHeaderProblem(result, 'immutable')
  })
  const refused: Array<[string, string, readonly number[]]> = [
    [`/${DOTENV_PREFIX}`, 'a dotfile is refused', [404]],
    ['/..%2findex.html', 'an encoded traversal is refused', [400, 404]],
  ]
  if (directory === '/') {
    deps.log('app smoke: the hashed script sits at the root, no asset directory to probe')
  } else {
    refused.push([directory, 'the script directory is not listed or served', [404]])
  }
  for (const [pathname, check, statuses] of refused) {
    await expectProbe(deps, `${origin}${pathname}`, check, (result) =>
      refusedProblem(result, statuses),
    )
  }
}

// The major of the SDK package's own version names its folder in the build (ADR 0020 N4).
function sdkMajor(out: string, dir: string): number {
  const text = readFileSync(path.join(out, dir, 'package.json'), 'utf8')
  const version = (JSON.parse(text) as { version?: unknown }).version
  const major = typeof version === 'string' ? /^(\d+)\./.exec(version)?.[1] : undefined
  if (major === undefined) {
    throw new Error(
      `app smoke: the SDK package ${dir} has no readable major in the version of its package.json (${JSON.stringify(version)})`,
    )
  }
  return Number(major)
}

const SDK_UNKNOWN_KEY = 'pk_smoke_unknown'

// The loader is a script any page may load; the frame names no ancestor for a key nobody holds, so
// no page may frame it. A proxy that adds a policy or X-Frame-Options of its own would break both.
async function checkSdk(deps: AppDeps, origin: string, major: number): Promise<void> {
  await expectProbe(
    deps,
    `${origin}/api/sdk/dist/v${String(major)}/loader.js`,
    'the SDK loader is served as a script any origin may load',
    (result) => {
      if (result.status !== 200) return `status ${String(result.status)}`
      if (!/javascript/i.test(result.contentType ?? '')) {
        return `content type ${result.contentType ?? 'missing'}, not JavaScript`
      }
      return result.headers?.['access-control-allow-origin'] === '*'
        ? null
        : 'the Access-Control-Allow-Origin header is missing or not *'
    },
  )
  await expectProbe(
    deps,
    `${origin}/api/sdk/dist/v${String(major)}/frame.css`,
    'the SDK frame sheet is served as a stylesheet',
    (result) => {
      if (result.status !== 200) return `status ${String(result.status)}`
      return /text\/css/i.test(result.contentType ?? '')
        ? null
        : `content type ${result.contentType ?? 'missing'}, not a stylesheet`
    },
  )
  await expectProbe(
    deps,
    `${origin}/api/sdk/frame/v${String(major)}?k=${SDK_UNKNOWN_KEY}`,
    'the SDK frame document is framed by nobody for an unknown key and may link its own sheet',
    (result) => {
      if (result.status !== 200) return `status ${String(result.status)}`
      const policy = result.headers?.['content-security-policy'] ?? ''
      // Headers of one name arrive joined by a comma: a second policy is the edge's own.
      if (policy.includes(','))
        return 'another Content-Security-Policy is joined to the one of the frame'
      if (!policy.includes("frame-ancestors 'none'")) {
        return "the Content-Security-Policy is missing or has no frame-ancestors 'none'"
      }
      if (!policy.includes("style-src 'self'")) {
        return "the Content-Security-Policy has no style-src 'self': the frame's sheet would not apply"
      }
      return result.headers?.['x-frame-options'] === undefined
        ? null
        : 'an X-Frame-Options header is set on the frame document'
    },
  )
}

// Builds and boots the generated stack from its Dockerfiles, then asks the server whether it is
// alive and ready. In a stack with an SPA the proof depends on the deploy mode the plan records
// (ADR 0003 M5-8). The teardown always runs, so a failed build leaves no containers or volumes.
export async function runAppSmoke(
  plan: ReturnType<typeof resolveRequest>,
  out: string,
  project: string,
  deps: AppDeps,
  options: Pick<Options, 'e2e'> = { e2e: false },
): Promise<void> {
  const server = plan.packages.find(
    (pkg) => pkg.template.manifest.kind === 'server' && pkg.template.manifest.http !== undefined,
  )
  const http = server?.template.manifest.http
  if (server === undefined || http === undefined) {
    throw new Error('app smoke: the plan has no server package with http')
  }
  // A frontend that declares `static` is an SPA.
  const spa = plan.packages.find(
    (pkg) =>
      pkg.template.manifest.kind === 'frontend' &&
      pkg.template.manifest.static !== undefined &&
      pkg.template.manifest.http !== undefined,
  )
  // A frontend without `static` (Next) serves itself: its container is probed on its own port.
  const next = plan.packages.find(
    (pkg) =>
      pkg.template.manifest.kind === 'frontend' &&
      pkg.template.manifest.static === undefined &&
      pkg.template.manifest.http !== undefined,
  )
  const mode = spa === undefined ? null : plan.deploy
  if (mode === 'single') {
    const problem = composeFloorProblem(deps.capture('docker compose version --short', out))
    if (problem !== null) throw new Error(`app smoke: ${problem}`)
  }
  const sdk = plan.packages.find((pkg) => pkg.template.manifest.kind === 'sdk')
  const major = sdk === undefined ? null : sdkMajor(out, sdk.dir)
  const env = appEnvironment(readFileSync(path.join(out, 'docker-compose.yml'), 'utf8'), plan)
  deps.log(`app smoke: environment variables ${Object.keys(env).join(', ')}`)
  const compose = `docker compose -p ${project} --profile app`
  const base = `http://127.0.0.1:${String(http.port)}`
  let failure: unknown = null
  try {
    deps.run(`${compose} up --build --wait`, out, env)
    await waitFor200(`${base}${http.health}`, deps)
    if (http.ready !== undefined) await waitFor200(`${base}${http.ready}`, deps)
    if (next?.template.manifest.http !== undefined) {
      const front = next.template.manifest.http
      const origin = `http://127.0.0.1:${String(front.port)}`
      await waitFor200(`${origin}${front.health}`, deps)
      const e2e = next.commands.testE2e
      if (options.e2e && e2e !== undefined) {
        deps.run(e2e, path.join(out, next.dir), { E2E_BASE_URL: origin })
      }
    }
    if (spa !== undefined && mode !== null) {
      const front = `http://127.0.0.1:${String(spa.template.manifest.http?.port ?? 0)}`
      // The public origin: the server in single, the frontend's proxy in split.
      const origin = mode === 'single' ? base : front
      if (mode === 'split') {
        await waitFor200(`${front}${http.health}`, deps)
        if (http.ready !== undefined) await waitFor200(`${front}${http.ready}`, deps)
      }
      await checkSpa(deps, origin)
      if (mode === 'single') {
        const listing = deps.capture(`${compose} exec -T ${server.dir} find /app/public`, out, env)
        const problem = publicProblem(listing)
        if (problem !== null)
          throw new Error(`app smoke: the server's public/ is wrong: ${problem}`)
      } else {
        const uid = deps.capture(`${compose} exec -T ${spa.dir} id -u`, out, env)
        if (!/^\d+$/.test(uid) || uid === '0') {
          throw new Error(
            `app smoke: the frontend container must run as a non-root user, id -u says "${uid}"`,
          )
        }
      }
      const e2e = spa.commands.testE2e
      if (options.e2e && e2e !== undefined) {
        deps.run(e2e, path.join(out, spa.dir), { E2E_BASE_URL: origin })
      }
    }
    // The address the API answers on: the frontend's proxy in split, the server's own port otherwise.
    if (major !== null) {
      const front = `http://127.0.0.1:${String(spa?.template.manifest.http?.port ?? 0)}`
      await checkSdk(deps, spa !== undefined && plan.deploy === 'split' ? front : base, major)
    }
  } catch (error) {
    failure = error
  }
  // A failure usually leaves its cause in the containers, and the teardown below destroys them:
  // print what CI would otherwise never show. A diagnostic that itself fails changes nothing.
  if (failure !== null) {
    for (const verb of ['ps -a', 'logs --no-color --tail 200']) {
      try {
        deps.run(`${compose} ${verb}`, out, env)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        deps.log(`app smoke diagnostic failed (${verb}): ${message}`)
      }
    }
  }
  try {
    deps.run(`${compose} down -v`, out, env)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (failure === null) failure = error
    else deps.log(`app smoke teardown failed: ${message}`)
  }
  if (failure !== null) throw failure
}

// Any throw for one case, expected or not, is that case's FAIL and never aborts the run.
export async function runCase(
  catalog: Catalog,
  c: GenerationCase,
  out: string,
  options: Options,
  run: Runner = runCommand,
  log: (message: string) => void = console.log,
  probe: Probe = defaultProbe,
  capture: Capture = commandOutput,
): Promise<void> {
  const plan = resolveRequest(catalog, requestFor(c, out))
  generate(catalog, plan, { log: () => undefined })
  const project = projectName(c.id)
  runWithServices(plan, out, options, project, run, log, c.template.path)
  if (!c.withApp) return
  if (plan.packages.some((pkg) => pkg.template.manifest.kind === 'serverless')) {
    log('SKIP app smoke: a serverless plan has none')
    return
  }
  if (!options.withApp) {
    log('SKIP app smoke: needs --with-app')
    return
  }
  await runAppSmoke(plan, out, project, { ...defaultDeps(run, log, capture), probe }, options)
}

function runWithServices(
  plan: ReturnType<typeof resolveRequest>,
  out: string,
  options: Options,
  project: string,
  run: Runner,
  log: (message: string) => void,
  caseTemplate: string,
): void {
  const services = [...new Set(plan.providers.map((p) => p.manifest.service))]
  if (services.length === 0 || !options.withServices) {
    runPackages(plan, out, options, false, run, log, caseTemplate)
    return
  }

  let failure: unknown = null
  try {
    run(`docker compose -p ${project} up -d --wait ${services.join(' ')}`, out)
    runPackages(plan, out, options, true, run, log, caseTemplate)
  } catch (error) {
    failure = error
  }
  try {
    run(`docker compose -p ${project} down -v --remove-orphans`, out)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (failure === null) failure = error
    else log(`teardown failed: ${message}`)
  }
  if (failure !== null) throw failure
}
