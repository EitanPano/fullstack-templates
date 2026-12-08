import { existsSync } from 'node:fs'
import path from 'node:path'
import type { CommandName, DeployMode } from './catalog'
import { commandOutput } from './commands'
import type { Brand } from './brand'
import { isApiKind } from './package-dir'
import type { GenerationPlan } from './plan'

export const PROVENANCE_PATH = '.fullstack/catalog.yaml'

export interface CatalogIdentity {
  repository: string
  version: string
  commit: string | null
}

export interface Provenance {
  schemaVersion: 1
  catalog: CatalogIdentity
  generatedAt: string
  stack: string | null
  // Present only when the plan has a server and a frontend.
  deploy?: DeployMode
  packages: Record<
    string,
    {
      template: string
      version: string
      flags: Record<string, boolean>
      capabilities: Record<string, string>
      commands: Partial<Record<CommandName, string>>
      http?: { port: number; health: string; ready?: string }
      // Only a package with a testE2e command (ADR 0023 P7): its suite runs on its own API, and
      // builds or starts these other package directories.
      e2eIsolated?: true
      e2eDependsOn?: string[]
    }
  >
  providers: Record<string, string>
  answers: { projectName: string; brand?: Brand }
}

// What a package's e2e suite builds or starts besides itself: the API package, and beside the
// Worker the sdk suite also every frontend, since its Worker is started without `--only`.
function e2eDependsOn(plan: GenerationPlan, pkg: GenerationPlan['packages'][number]): string[] {
  const api = plan.packages.find((p) => isApiKind(p.template.manifest.kind))
  if (api === undefined) return []
  const frontends =
    pkg.template.manifest.kind === 'sdk' && api.template.manifest.kind === 'serverless'
      ? plan.frontends.map((f) => f.dir)
      : []
  return [api.dir, ...frontends]
}

// A rerun adds packages to a project: the ones generated earlier stay recorded as they were.
// One exception: an earlier sdk beside a serverless API gains the frontends this run adds. Its
// Worker serves them too (ADR 0023 P7), and a list that misses one would let its suite run
// beside the suite that builds that frontend.
export function mergeEarlierPackages(
  earlier: Provenance['packages'] | undefined,
  current: Provenance['packages'],
): Provenance['packages'] {
  const merged = { ...earlier, ...current }
  const kindOf = (dir: string) => merged[dir]?.template.split('/')[0]
  if (!Object.keys(merged).some((dir) => kindOf(dir) === 'serverless')) return merged
  const added = Object.keys(current).filter((dir) => kindOf(dir) === 'frontend')
  for (const [dir, pkg] of Object.entries(earlier ?? {})) {
    const listed = pkg.e2eDependsOn
    if (dir in current || kindOf(dir) !== 'sdk' || listed === undefined) continue
    const missing = added.filter((frontend) => !listed.includes(frontend))
    if (missing.length > 0) merged[dir] = { ...pkg, e2eDependsOn: [...listed, ...missing] }
  }
  return merged
}

export function buildProvenance(
  plan: GenerationPlan,
  catalog: CatalogIdentity,
  now: Date,
): Provenance {
  const packages: Provenance['packages'] = {}
  for (const pkg of plan.packages) {
    const { manifest, path } = pkg.template
    packages[pkg.dir] = {
      template: path,
      version: manifest.version,
      flags: pkg.flags,
      capabilities: pkg.capabilities,
      commands: pkg.commands,
      // The assigned port: another package of the plan may have taken the template's own.
      ...(manifest.http === undefined
        ? {}
        : { http: { ...manifest.http, port: pkg.port ?? manifest.http.port } }),
      ...(pkg.commands.testE2e === undefined
        ? {}
        : { e2eIsolated: true as const, e2eDependsOn: e2eDependsOn(plan, pkg) }),
    }
  }
  return {
    schemaVersion: 1,
    catalog,
    generatedAt: now.toISOString(),
    stack: plan.stackId,
    ...(plan.deploy === null ? {} : { deploy: plan.deploy }),
    packages,
    providers: Object.fromEntries(plan.providers.map((p) => [p.kind, p.id])),
    answers: {
      projectName: plan.projectName,
      ...(plan.brand === null ? {} : { brand: plan.brand.inputs }),
    },
  }
}

// A catalog nested inside some other repository must not report that repository's identity,
// so only a `.git` at the root itself counts (a directory, or a file in a worktree).
function isRepositoryRoot(root: string): boolean {
  return existsSync(path.join(root, '.git'))
}

// The root is the working directory, not a `-C` argument: commandOutput splits on whitespace.
function gitLines(root: string, args: string): string[] {
  try {
    return commandOutput(`git ${args}`, root)
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '')
  } catch {
    return []
  }
}

const SEMVER_TAG = /^v(\d+)\.(\d+)\.(\d+)$/

function highestVersionTag(tags: string[]): string | null {
  const key = (tag: string) => (SEMVER_TAG.exec(tag) ?? []).slice(1).map(Number)
  const versions = tags.filter((tag) => SEMVER_TAG.test(tag))
  versions.sort((a, b) => {
    const [ka, kb] = [key(a), key(b)]
    for (let i = 0; i < 3; i++) if (ka[i] !== kb[i]) return (kb[i] ?? 0) - (ka[i] ?? 0)
    return 0
  })
  return versions[0] ?? null
}

// A remote recorded in provenance is committed to the project; credentials must not travel with it.
function withoutCredentials(url: string): string {
  return url.replace(/^([a-z][a-z0-9+.-]*:\/\/)[^/@]*@/i, '$1')
}

// commandOutput lets git's stderr through, so each query is one that exits quietly: git is never
// run outside a repository root, `tag --points-at` prints nothing instead of failing like
// `describe --exact-match`, and `rev-parse --verify -q` is silent in a repository with no commit.
export function catalogIdentity(root: string, version?: string): CatalogIdentity {
  if (!isRepositoryRoot(root)) {
    return { repository: 'local', version: version ?? 'unversioned', commit: null }
  }
  const remote = gitLines(root, 'config --get remote.origin.url')[0]
  return {
    repository: remote === undefined ? 'local' : withoutCredentials(remote),
    version: version ?? highestVersionTag(gitLines(root, 'tag --points-at HEAD')) ?? 'unversioned',
    commit: gitLines(root, 'rev-parse --verify -q HEAD')[0] ?? null,
  }
}
