import {
  CAPABILITY_KINDS,
  DEPLOY_MODES,
  FRONTEND_TYPES,
  SDK_SELECTION,
  SERVER_PREFIX,
  SIDENAV_SELECTION,
  SIDENAV_TYPES,
  TYPE_PREFIX,
  frontendType,
  type FrontendType,
  SERVERLESS_FACT,
  defaultDir,
  serverSelectionNames,
  type Catalog,
  type CapabilitySpec,
  type CommandName,
  type DeployMode,
  type LoadedOverlay,
  type LoadedProvider,
  type LoadedTemplate,
} from './catalog'
import {
  BRAND_KEYS,
  BrandError,
  brandNotes,
  brandPlaceholders,
  resolveBrand,
  type Brand,
  type BrandInput,
} from './brand'
import { isKind } from './capability-kinds'
import { migrateServiceName } from './compose'
import { DIR_PATTERN, isApiKind, isSdkKind, memberProblems } from './package-dir'
import { sdkGlobalProblem, toProjectName } from './placeholders'
import { ThemeError } from './theme'

export interface Answers {
  projectName?: string
  // Validated in resolveRequest, so a bad value from a JSON file names the reason.
  deploy?: string
  // The brand inputs of the frontend; the CLI options override them.
  brand?: BrandInput
  packages?: Record<
    string,
    { flags?: Record<string, boolean>; capabilities?: Record<string, string> }
  >
}

export interface RequestInput {
  out: string
  name: string
  stack?: string
  template?: string
  dir?: string
  flags: string[]
  capabilities: string[]
  answers?: Answers
  catalogVersion?: string
  skipPostGenerate: boolean
  // The --deploy value; overrides the answers file like a flag shorthand does.
  deploy?: string
  // The brand options; each overrides the same key of answers.brand.
  brand?: BrandInput
  // The --frontend pairs, in the order given (ADR 0015 F1).
  frontends?: FrontendRequest[]
  // The --sdk pairs; at most one is accepted, so a second names itself (ADR 0020 K1, K2).
  sdks?: SdkRequest[]
}

export interface FrontendRequest {
  dir: string
  template: string
}

export interface SdkRequest {
  dir: string
  template: string
}

export interface PackagePlan {
  dir: string
  template: LoadedTemplate
  flags: Record<string, boolean>
  // Kind to provider id, only the selected ones.
  capabilities: Record<string, string>
  // The selected overlays, in the order the template declares its capability kinds.
  overlays: LoadedOverlay[]
  // The template's commands plus those of each selected overlay.
  commands: Partial<Record<CommandName, string>> & { check: string }
  selections: Record<string, boolean>
  serverDir: string | null
  serverPort: number | null
  // The dev port of this package: its template's http.port, or the lowest free port above it when
  // an earlier package of the plan holds that one (ADR 0015 F2). Null without http.
  port: number | null
  // The server package's dev command, null when the plan has no server (or it declares none).
  serverDevCommand: string | null
  contractSkipped: boolean
}

export interface GenerationPlan {
  out: string
  projectName: string
  stackId: string | null
  packages: PackagePlan[]
  // The frontend packages, in plan order; the first is the one __FRONTEND_DIR__ names.
  frontends: PackagePlan[]
  // The sdk package, or null; it is never one of the frontends (ADR 0020 K1).
  sdk: PackagePlan | null
  // Providers selected by any package, unique, ordered by kind then id.
  providers: LoadedProvider[]
  catalogVersion: string | undefined
  skipPostGenerate: boolean
  // Null unless the plan has both a server and a frontend: a lone package has no mode to choose,
  // and a serverless API has none at all.
  deploy: DeployMode | null
  // The resolved brand inputs and the placeholders built from them; null without a frontend.
  brand: PlanBrand | null
  // The brand options given to a plan with no frontend, which has nowhere to apply them.
  ignoredBrand: string[]
}

export interface PlanBrand {
  inputs: Brand
  placeholders: Record<string, string>
  // Notes for the log: what the theme builder changed from the inputs.
  notes: string[]
}

export class PlanError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PlanError'
  }
}

interface Member {
  dir: string
  template: LoadedTemplate
}

// One --frontend value: <dir>=<template>.
export function parseFrontendArg(entry: string): FrontendRequest {
  const at = entry.indexOf('=')
  if (at <= 0 || at === entry.length - 1) {
    throw new PlanError(`--frontend must read <dir>=<template>: ${entry}`)
  }
  return { dir: entry.slice(0, at), template: entry.slice(at + 1) }
}

// One --sdk value: <dir>=<template>.
export function parseSdkArg(entry: string): SdkRequest {
  const at = entry.indexOf('=')
  if (at <= 0 || at === entry.length - 1) {
    throw new PlanError(`--sdk must read <dir>=<template>: ${entry}`)
  }
  return { dir: entry.slice(0, at), template: entry.slice(at + 1) }
}

// The requested sdk as a member: it needs a stack, whose API package it calls, and a template
// of the sdk kind in a directory of its own.
function sdkMember(catalog: Catalog, input: RequestInput): Member | undefined {
  const requested = input.sdks ?? []
  if (requested.length > 1) {
    throw new PlanError('--sdk is given twice: a plan takes one sdk package')
  }
  const [one] = requested
  if (one === undefined) return undefined
  if (input.template !== undefined) {
    throw new PlanError(
      '--sdk cannot be combined with --template: give --stack, whose API it calls',
    )
  }
  if (input.stack === undefined) {
    throw new PlanError('--sdk needs --stack: an sdk package has no API to call without one')
  }
  if (!DIR_PATTERN.test(one.dir)) throw new PlanError(`invalid package dir: ${one.dir}`)
  const globalProblem = sdkGlobalProblem(one.dir)
  if (globalProblem !== null) throw new PlanError(globalProblem)
  const template = catalog.templates.get(one.template)
  if (!template) throw new PlanError(`unknown template: ${one.template}`)
  if (!isSdkKind(template.manifest.kind)) {
    throw new PlanError(`${one.template} is not an sdk template, it is a ${template.manifest.kind}`)
  }
  return { dir: one.dir, template }
}

// The requested frontends as members: each dir well formed and used once, each template a
// frontend of the catalog.
function frontendMembers(catalog: Catalog, requested: FrontendRequest[]): Member[] {
  const seen = new Set<string>()
  return requested.map(({ dir, template: path }) => {
    if (!DIR_PATTERN.test(dir)) throw new PlanError(`invalid package dir: ${dir}`)
    if (seen.has(dir)) throw new PlanError(`frontend dir "${dir}" is listed twice`)
    seen.add(dir)
    const template = catalog.templates.get(path)
    if (!template) throw new PlanError(`unknown template: ${path}`)
    if (template.manifest.kind !== 'frontend') {
      throw new PlanError(`${path} is not a frontend template, it is a ${template.manifest.kind}`)
    }
    return { dir, template }
  })
}

// The listed frontends take the place of the stack's frontend member; the other members keep
// their places. A listed template is the stack's own or one its stack.yaml names under
// `frontends:` (ADR 0017 D1), and another template is taken only as one of several frontends
// (D2): alone beside the API it would be a stack nobody has run.
function replaceStackFrontends(
  stackId: string,
  stackFrontends: readonly string[],
  members: Member[],
  listed: Member[],
): Member[] {
  const isFrontend = (m: Member) => m.template.manifest.kind === 'frontend'
  const own = [...new Set(members.filter(isFrontend).map((m) => m.template.path))]
  if (own.length === 0) {
    throw new PlanError(`stack ${stackId} has no frontend member, so --frontend cannot apply`)
  }
  for (const item of listed) {
    if (own.includes(item.template.path)) continue
    const takes = [...own, ...stackFrontends].join(', ')
    const said = `stack ${stackId} takes ${takes} for a frontend, but --frontend ${item.dir} lists ${item.template.path}`
    if (!stackFrontends.includes(item.template.path)) {
      throw new PlanError(`${said}: the stack lists no such template under frontends`)
    }
    if (listed.length < 2) {
      throw new PlanError(
        `${said}: it is taken only as one of several frontends, and this request lists one`,
      )
    }
  }
  const result: Member[] = []
  let placed = false
  for (const member of members) {
    if (!isFrontend(member)) result.push(member)
    else if (!placed) {
      result.push(...listed)
      placed = true
    }
  }
  return result
}

function resolveMembers(
  catalog: Catalog,
  input: RequestInput,
): { members: Member[]; stackId: string | null } {
  const sdk = sdkMember(catalog, input)
  const listed = frontendMembers(catalog, input.frontends ?? [])
  if (listed.length > 0 && input.template !== undefined) {
    throw new PlanError('--frontend replaces --template for a frontend; give one of them')
  }
  // Several frontends with no stack are refused later, with the other rules on the member set.
  const lone = input.stack === undefined && input.template === undefined && listed.length > 0
  if (!lone && (input.stack === undefined) === (input.template === undefined)) {
    throw new PlanError('give exactly one of a stack, a template and a lone --frontend')
  }
  if (lone) {
    if (input.dir !== undefined) throw new PlanError('--dir only applies with --template')
    return { members: listed, stackId: null }
  }
  if (input.stack !== undefined) {
    if (input.dir !== undefined) throw new PlanError('--dir only applies with --template')
    const stack = catalog.stacks.get(input.stack)
    if (!stack) throw new PlanError(`unknown stack: ${input.stack}`)
    const members = stack.manifest.packages.map((entry) => {
      const template = catalog.templates.get(entry.template)
      if (!template)
        throw new PlanError(`stack ${input.stack} uses unknown template ${entry.template}`)
      return { dir: entry.dir, template }
    })
    const placed =
      listed.length === 0
        ? members
        : replaceStackFrontends(input.stack, stack.manifest.frontends ?? [], members, listed)
    return { members: sdk === undefined ? placed : [...placed, sdk], stackId: input.stack }
  }
  const template = catalog.templates.get(input.template as string)
  if (!template) throw new PlanError(`unknown template: ${input.template}`)
  if (isSdkKind(template.manifest.kind)) {
    throw new PlanError(
      `${template.path} is an sdk template: it joins a plan with --sdk <dir>=<template> and --stack`,
    )
  }
  const dir = input.dir ?? defaultDir(template.manifest)
  if (!DIR_PATTERN.test(dir)) throw new PlanError(`invalid package dir: ${dir}`)
  return { members: [{ dir, template }], stackId: null }
}

// A package keeps its template's port unless an earlier package of the plan holds it; then it takes
// the lowest free port above (ADR 0015 F2). Keyed by dir; a package without http has none.
function assignPorts(members: Member[]): Map<string, number> {
  const taken = new Set<number>()
  const ports = new Map<string, number>()
  for (const member of members) {
    const wanted = member.template.manifest.http?.port
    if (wanted === undefined) continue
    let port = wanted
    while (taken.has(port)) port++
    taken.add(port)
    ports.set(member.dir, port)
  }
  return ports
}

// Producers first so a consumer's contract step finds the server's contract file.
function orderForContract(members: Member[]): Member[] {
  const consumes = (m: Member) =>
    m.template.manifest.contract !== undefined && 'consumes' in m.template.manifest.contract
  return [...members.filter((m) => !consumes(m)), ...members.filter(consumes)]
}

function parsePair(entry: string, what: string): [string, string] {
  const at = entry.indexOf('=')
  if (at <= 0 || at === entry.length - 1)
    throw new PlanError(`${what} must read name=value: ${entry}`)
  return [entry.slice(0, at), entry.slice(at + 1)]
}

function routeShorthandFlags(
  members: Member[],
  entries: string[],
): Map<string, Record<string, boolean>> {
  const routed = new Map<string, Record<string, boolean>>()
  for (const entry of entries) {
    const [name, value] = parsePair(entry, 'a flag')
    if (value !== 'true' && value !== 'false') {
      throw new PlanError(`flag ${name} must be true or false, got ${value}`)
    }
    const owners = members.filter((m) => m.template.manifest.flags?.[name] !== undefined)
    if (owners.length === 0) throw new PlanError(`unknown flag: ${name}`)
    if (owners.length > 1) {
      const dirs = owners.map((m) => m.dir).join(' and ')
      throw new PlanError(
        `flag ${name} is ambiguous: declared by ${dirs}; set it in an answers file`,
      )
    }
    const dir = (owners[0] as Member).dir
    routed.set(dir, { ...routed.get(dir), [name]: value === 'true' })
  }
  return routed
}

// A declared kind with an empty provider list still counts as declared.
function declaredSpec(template: LoadedTemplate, kind: string): CapabilitySpec | undefined {
  return isKind(kind) ? template.manifest.capabilities?.[kind] : undefined
}

function routeShorthandCapabilities(
  members: Member[],
  entries: string[],
): Map<string, Record<string, string>> {
  const routed = new Map<string, Record<string, string>>()
  for (const entry of entries) {
    const [kind, provider] = parsePair(entry, 'a capability')
    const owners = members.filter((m) => declaredSpec(m.template, kind) !== undefined)
    if (owners.length === 0) throw new PlanError(`unknown capability: ${kind}`)
    if (owners.length > 1) {
      const dirs = owners.map((m) => m.dir).join(' and ')
      throw new PlanError(
        `capability ${kind} is ambiguous: declared by ${dirs}; set it in an answers file`,
      )
    }
    const owner = owners[0] as Member
    assertListed(owner, kind, provider)
    routed.set(owner.dir, { ...routed.get(owner.dir), [kind]: provider })
  }
  return routed
}

// "server", "single", "sdk", "frontend", "sidenav" and "type" are reserved: a manifest cannot declare a flag of any of them. A marker
// asks whether the plan has a server package (a lone frontend must not depend on one) and whether
// the plan deploys as one image, which only a plan with a server can.
export const SERVER_SELECTION = 'server'
export const SINGLE_SELECTION = 'single'
// Only a serverless package has it: the plan holds a frontend, so its files may point at it.
export const FRONTEND_SELECTION = 'frontend'
// Likewise: the plan holds more than one frontend (ADR 0015 F2). A frontend package has it too.
export const FRONTENDS_SELECTION = 'frontends'

// The type selections live in catalog.ts beside the other reserved names; re-exported for callers.
export { FRONTEND_TYPES, SIDENAV_SELECTION, TYPE_PREFIX, frontendType, type FrontendType }

// Shared by the plan and the marker dry-run so the two cannot drift: every flag, the reserved
// server and single, then per declared kind `<kind>` (a provider is selected) and `<kind>:<provider>` for
// each provider the template lists. A frontend also gets `server:<name>` for each flag and
// capability kind of the stack's server (`serverFacts`, keyed by the bare name).
export function selectionsFor(
  template: LoadedTemplate,
  flags: Record<string, boolean>,
  hasServer: boolean,
  single: boolean,
  capabilities: Record<string, string>,
  serverFacts: Readonly<Record<string, boolean>> = {},
  hasFrontend?: boolean,
  severalFrontends = false,
  hasSdk = false,
  type: FrontendType | null = null,
): Record<string, boolean> {
  const selections: Record<string, boolean> = {
    ...flags,
    [SERVER_SELECTION]: hasServer,
    [SINGLE_SELECTION]: hasServer && single,
    [SDK_SELECTION]: hasSdk,
  }
  for (const [name, on] of Object.entries(serverFacts)) selections[SERVER_PREFIX + name] = on
  if (hasFrontend !== undefined) {
    selections[FRONTEND_SELECTION] = hasFrontend
    selections[FRONTENDS_SELECTION] = hasFrontend && severalFrontends
  } else if (template.manifest.kind === 'frontend') {
    // A frontend package asks the same question of its plan: is there a second frontend?
    selections[FRONTENDS_SELECTION] = severalFrontends
  }
  if (template.manifest.kind === 'frontend') {
    for (const each of FRONTEND_TYPES) selections[TYPE_PREFIX + each] = each === type
    selections[SIDENAV_SELECTION] = type !== null && SIDENAV_TYPES.includes(type)
  }
  for (const [kind, spec] of Object.entries(template.manifest.capabilities ?? {})) {
    selections[kind] = capabilities[kind] !== undefined
    for (const provider of spec.providers) {
      selections[`${kind}:${provider}`] = capabilities[kind] === provider
    }
  }
  return selections
}

function isDeployMode(value: string): value is DeployMode {
  return (DEPLOY_MODES as readonly string[]).includes(value)
}

// The mode of a plan with a server and a frontend; null for a lone package, where only split is
// accepted (it is true of any one package) and single has nothing to join.
function resolveDeploy(
  requested: string | undefined,
  server: Member | undefined,
  frontend: Member | undefined,
): DeployMode | null {
  if (requested !== undefined && !isDeployMode(requested)) {
    throw new PlanError(`unknown deploy mode "${requested}": expected ${DEPLOY_MODES.join(' or ')}`)
  }
  const servable = frontend?.template.manifest.static !== undefined
  if (requested !== undefined && frontend?.template.manifest.docker === false) {
    throw new PlanError(
      `${frontend.template.path} ships no image (docker: false), so deploy ${requested} cannot apply; remove --deploy`,
    )
  }
  if (requested === 'single') {
    if (server === undefined) {
      throw new PlanError('deploy single needs a server package in the plan, which has none')
    }
    if (frontend === undefined) {
      throw new PlanError('deploy single needs a frontend package in the plan, which has none')
    }
    if (!servable) {
      throw new PlanError(
        `${frontend.template.path} declares no static, so deploy single cannot serve it from the server`,
      )
    }
  }
  if (server === undefined || frontend === undefined) return null
  return requested ?? (servable ? 'single' : 'split')
}

function assertListed(member: Member, kind: string, provider: string): void {
  const spec = declaredSpec(member.template, kind)
  if (spec === undefined) {
    throw new PlanError(`unknown capability for ${member.dir}: ${kind}`)
  }
  if (!spec.providers.includes(provider)) {
    const listed =
      spec.providers.length === 0 ? 'it lists none' : `it lists ${spec.providers.join(', ')}`
    throw new PlanError(
      `${member.dir} has no provider "${provider}" for capability ${kind}: ${listed}`,
    )
  }
}

function overlaysFor(member: Member, capabilities: Record<string, string>): LoadedOverlay[] {
  const overlays: LoadedOverlay[] = []
  for (const kind of Object.keys(member.template.manifest.capabilities ?? {})) {
    const provider = capabilities[kind]
    if (provider === undefined) continue
    const overlay = member.template.overlays.get(`${kind}/${provider}`)
    if (overlay === undefined) {
      throw new PlanError(`${member.dir}: no overlay for ${kind}/${provider}`)
    }
    overlays.push(overlay)
  }
  return overlays
}

function providersFor(catalog: Catalog, packages: PackagePlan[]): LoadedProvider[] {
  const found = new Map<string, LoadedProvider>()
  for (const pkg of packages) {
    for (const overlay of pkg.overlays) {
      const key = `${overlay.kind}/${overlay.provider}`
      const provider = catalog.providers.get(key)
      if (provider === undefined) throw new PlanError(`${pkg.dir}: unknown provider ${key}`)
      found.set(key, provider)
    }
  }
  return [...found.values()].sort(
    (a, b) =>
      CAPABILITY_KINDS.indexOf(a.kind) - CAPABILITY_KINDS.indexOf(b.kind) ||
      a.id.localeCompare(b.id),
  )
}

// The flags and capability kinds of the server package as the frontend sees them: every name any
// server of the catalog declares, off unless this server has it on. A plan without a server has
// them all off.
function serverFactsFor(
  catalog: Catalog,
  server: PackagePlan | undefined,
): Record<string, boolean> {
  const facts: Record<string, boolean> = {}
  for (const name of serverSelectionNames(catalog.templates.values())) facts[name] = false
  for (const [name, on] of Object.entries(server?.flags ?? {})) facts[name] = on
  for (const kind of Object.keys(server?.capabilities ?? {})) facts[kind] = true
  // The reserved fact: the plan's API is a serverless package (ADR 0017 D4).
  facts[SERVERLESS_FACT] = server?.template.manifest.kind === 'serverless'
  return facts
}

// answers.brand, then the options over it. An unknown key or a non-string names itself.
function mergeBrand(fromAnswers: unknown, fromOptions: BrandInput | undefined): BrandInput {
  const merged: Record<string, string> = {}
  if (fromAnswers !== undefined) {
    if (typeof fromAnswers !== 'object' || fromAnswers === null || Array.isArray(fromAnswers)) {
      throw new PlanError('answers.brand must be an object')
    }
    for (const [key, value] of Object.entries(fromAnswers)) {
      if (!(BRAND_KEYS as readonly string[]).includes(key)) {
        throw new PlanError(`unknown answers.brand key: ${key} (known: ${BRAND_KEYS.join(', ')})`)
      }
      if (typeof value !== 'string') throw new PlanError(`answers.brand.${key} must be a string`)
      merged[key] = value
    }
  }
  for (const [key, value] of Object.entries(fromOptions ?? {})) {
    if (value !== undefined) merged[key] = value
  }
  return merged
}

function planBrand(input: RequestInput, projectName: string): PlanBrand {
  try {
    const inputs = resolveBrand(mergeBrand(input.answers?.brand, input.brand), projectName)
    return { inputs, placeholders: brandPlaceholders(inputs), notes: brandNotes(inputs) }
  } catch (error) {
    if (error instanceof BrandError || error instanceof ThemeError) {
      throw new PlanError(error.message)
    }
    throw error
  }
}

export function resolveRequest(catalog: Catalog, input: RequestInput): GenerationPlan {
  const { members: declared, stackId } = resolveMembers(catalog, input)
  const members = orderForContract(declared)

  const answerPackages = input.answers?.packages ?? {}
  for (const dir of Object.keys(answerPackages)) {
    if (!members.some((m) => m.dir === dir)) {
      throw new PlanError(`answers name package ${dir}, which is not in the plan`)
    }
  }

  const [problem] = memberProblems(
    members.map((m) => ({ dir: m.dir, path: m.template.path, manifest: m.template.manifest })),
  )
  if (problem !== undefined) throw new PlanError(problem)
  // The plan's API: a server, or a serverless package that has no deploy mode (ADR 0014 K1).
  const server = members.find((m) => isApiKind(m.template.manifest.kind))
  const serverless = server?.template.manifest.kind === 'serverless'
  const sdkMemberOfPlan = members.find((m) => isSdkKind(m.template.manifest.kind))
  const hasSdk = sdkMemberOfPlan !== undefined
  const frontendMembersOfPlan = members.filter((m) => m.template.manifest.kind === 'frontend')
  const frontend = frontendMembersOfPlan[0]
  // The API maps a request's host to a frontend by its directory, as one host label and one folder.
  const nested = frontendMembersOfPlan.find((m) => m.dir.includes('/'))
  if (frontendMembersOfPlan.length > 1 && nested !== undefined) {
    throw new PlanError(
      `with several frontends each directory is one name: ${nested.dir} holds a slash (it becomes a host name and a folder)`,
    )
  }
  const ports = assignPorts(members)
  const requestedDeploy = input.deploy ?? input.answers?.deploy
  if (serverless && requestedDeploy !== undefined) {
    throw new PlanError(
      `${server.template.path} has no deploy mode (it ships no Docker image), so deploy ${requestedDeploy} cannot apply; remove --deploy`,
    )
  }
  const deploy = resolveDeploy(requestedDeploy, serverless ? undefined : server, frontend)

  const shorthand = routeShorthandFlags(members, input.flags)
  const shorthandCapabilities = routeShorthandCapabilities(members, input.capabilities)
  const packages = members.map((member): PackagePlan => {
    const specs = member.template.manifest.flags ?? {}
    const flags: Record<string, boolean> = {}
    for (const [name, spec] of Object.entries(specs)) flags[name] = spec.default
    const answered = answerPackages[member.dir]?.flags ?? {}
    for (const [name, value] of Object.entries(answered)) {
      if (specs[name] === undefined) throw new PlanError(`unknown flag for ${member.dir}: ${name}`)
      flags[name] = value
    }
    Object.assign(flags, shorthand.get(member.dir))
    const capabilities: Record<string, string> = {}
    for (const [kind, provider] of Object.entries(answerPackages[member.dir]?.capabilities ?? {})) {
      assertListed(member, kind, provider)
      capabilities[kind] = provider
    }
    Object.assign(capabilities, shorthandCapabilities.get(member.dir))
    const overlays = overlaysFor(member, capabilities)
    const consumer =
      member.template.manifest.contract !== undefined &&
      'consumes' in member.template.manifest.contract
    const contractSkipped = consumer && server === undefined
    const plan: PackagePlan = {
      dir: member.dir,
      template: member.template,
      flags,
      capabilities,
      overlays,
      commands: Object.assign(
        {},
        member.template.manifest.commands,
        ...overlays.map((overlay) => overlay.manifest.commands),
      ) as PackagePlan['commands'],
      selections: selectionsFor(
        member.template,
        flags,
        server !== undefined,
        deploy === 'single',
        capabilities,
        {},
        member.template.manifest.kind === 'serverless' ? frontend !== undefined : undefined,
        frontendMembersOfPlan.length > 1,
        hasSdk,
        frontendType(member.dir),
      ),
      serverDir: server?.dir ?? null,
      serverPort: server === undefined ? null : (ports.get(server.dir) ?? null),
      port: ports.get(member.dir) ?? null,
      serverDevCommand: null,
      contractSkipped,
    }
    // A contract consumer without a server has no contract to run: provenance, the case runner and
    // the harness never see the command (ADR 0011).
    if (contractSkipped) delete plan.commands.contract
    return plan
  })

  // A frontend sees the server's flags and capabilities, so these selections wait until every
  // package is planned: the order of the members decides nothing.
  const serverPlan = packages.find((pkg) => pkg.dir === server?.dir)
  for (const pkg of packages) {
    if (isApiKind(pkg.template.manifest.kind)) continue
    pkg.selections = selectionsFor(
      pkg.template,
      pkg.flags,
      server !== undefined,
      deploy === 'single',
      pkg.capabilities,
      serverFactsFor(catalog, serverPlan),
      undefined,
      frontendMembersOfPlan.length > 1,
      hasSdk,
      frontendType(pkg.dir),
    )
  }

  // The server's commands include its capabilities', so they are known only once every package is.
  const serverDevCommand = packages.find((pkg) => pkg.dir === server?.dir)?.commands.dev ?? null
  for (const pkg of packages) pkg.serverDevCommand = serverDevCommand

  const providers = providersFor(catalog, packages)
  // The provider's service and a package would be one Compose service: the provider would be
  // dropped and the package would depend on itself.
  for (const provider of providers) {
    const clash = packages.find((pkg) => pkg.dir === provider.manifest.service)
    if (clash !== undefined) {
      throw new PlanError(
        `package dir "${clash.dir}" is the Compose service name of provider ${provider.kind}/${provider.id}; choose another dir`,
      )
    }
  }

  // The derived one-shot service is a Compose service of its own; a package or a provider with
  // the same name would be replaced by it.
  for (const pkg of packages) {
    if (!pkg.overlays.some((overlay) => overlay.manifest.container !== undefined)) continue
    const derived = migrateServiceName(pkg.dir)
    const packageClash = packages.find((other) => other.dir === derived)
    if (packageClash !== undefined) {
      throw new PlanError(
        `package dir "${derived}" is the Compose service name derived for the migration of "${pkg.dir}"; choose another dir`,
      )
    }
    const providerClash = providers.find((provider) => provider.manifest.service === derived)
    if (providerClash !== undefined) {
      throw new PlanError(
        `derived migrate service "${derived}" is the Compose service name of provider ${providerClash.kind}/${providerClash.id}`,
      )
    }
  }

  const projectName = toProjectName(input.answers?.projectName ?? input.name)
  // Only a plan with a frontend has a brand: a server-only plan must not fail on a display name
  // derived from its project name.
  const brand = frontend === undefined ? null : planBrand(input, projectName)
  const ignoredBrand =
    frontend === undefined ? Object.keys(mergeBrand(input.answers?.brand, input.brand)) : []
  return {
    out: input.out,
    projectName,
    stackId,
    packages,
    frontends: packages.filter((pkg) => pkg.template.manifest.kind === 'frontend'),
    sdk: packages.find((pkg) => isSdkKind(pkg.template.manifest.kind)) ?? null,
    providers,
    catalogVersion: input.catalogVersion,
    skipPostGenerate: input.skipPostGenerate,
    deploy,
    brand,
    ignoredBrand,
  }
}
