import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { SDK_SELECTION, SERVER_PREFIX, type LoadedOverlay, type LoadedTemplate } from './catalog'
import { inGeneratedDir, listFiles } from './files'
import {
  applyMarkers,
  commentSyntaxFor,
  commentSyntaxesFor,
  findLeftoverMarker,
  MarkerError,
} from './markers'
import { GENERATED_PLACEHOLDERS, isTextFile } from './placeholders'
import { UNPROCESSED_HINT, findUnprocessed } from './unprocessed'
import { isApiKind } from './package-dir'
import {
  FRONTENDS_SELECTION,
  FRONTEND_TYPES,
  FRONTEND_SELECTION,
  SERVER_SELECTION,
  SINGLE_SELECTION,
  selectionsFor,
} from './plan'

// Every choice of providers: for each declared kind, none or one listed provider.
function capabilityCombinations(template: LoadedTemplate): Record<string, string>[] {
  let combinations: Record<string, string>[] = [{}]
  for (const [kind, spec] of Object.entries(template.manifest.capabilities ?? {})) {
    combinations = combinations.flatMap((chosen) => [
      chosen,
      ...spec.providers.map((provider) => ({ ...chosen, [kind]: provider })),
    ])
  }
  return combinations
}

function relative(from: string, file: string): string {
  return path.relative(from, file).split(path.sep).join('/')
}

// What a generation with these overlays would apply markers to: compose.yaml, each overlay's
// files, and the base files no overlay replaces (same relative path).
function candidateFiles(template: LoadedTemplate, overlays: LoadedOverlay[]): string[] {
  const base = path.join(template.dir, 'base')
  const replaced = new Set(
    overlays.flatMap((overlay) =>
      listFiles(overlay.overlayDir).map((file) => relative(overlay.overlayDir, file)),
    ),
  )
  const kept = listFiles(base).filter((file) => !replaced.has(relative(base, file)))
  const added = overlays.flatMap((overlay) => listFiles(overlay.overlayDir))
  return [...kept, ...added, path.join(template.dir, 'compose.yaml')].filter(
    (file) => existsSync(file), // compose.yaml is optional
  )
}

// The file's path inside the generated package: under base/ or under an overlay's own directory.
function packagePath(template: LoadedTemplate, overlays: LoadedOverlay[], file: string): string {
  for (const root of [path.join(template.dir, 'base'), ...overlays.map((o) => o.overlayDir)]) {
    const inside = relative(root, file)
    if (!inside.startsWith('..') && !path.isAbsolute(inside)) return inside
  }
  return relative(template.dir, file)
}

function filesFor(template: LoadedTemplate, overlays: LoadedOverlay[]): string[] {
  return candidateFiles(template, overlays).filter(
    (file) => isTextFile(file) && commentSyntaxFor(file) !== undefined,
  )
}

// Files of a type the generator does not process must not hold a marker or a placeholder.
function unprocessedProblems(template: LoadedTemplate): string[] {
  const overlays = [...template.overlays.values()]
  const declared = [...new Set([...template.manifest.placeholders, ...GENERATED_PLACEHOLDERS])]
  const files = new Set(candidateFiles(template, overlays))
  return [...files].flatMap((file) => {
    const found = findUnprocessed(file, declared)
    return found === null
      ? []
      : [`${relative(template.dir, file)}: holds ${found}, but ${UNPROCESSED_HINT}`]
  })
}

// Every `@name` in a file, with or without the -start and -end suffixes: a superset of its markers
// is enough for the projection key.
const MARKER_NAME = /@([a-z][a-z0-9-]*(?::[a-z0-9-]+)?)/g

// `serverNames` are the flags and capability kinds the catalog servers declare; a frontend sees
// each as server:<name>, on or off, and on only when the plan has a server.
export function dryRunMarkers(
  template: LoadedTemplate,
  serverNames: readonly string[] = [],
): string[] {
  // The reserved selections vary like flags: the plan may or may not hold a server, and with one
  // it may deploy as a single image.
  // An API package has no server to look at; a serverless one may see the plan's frontend.
  const kind = template.manifest.kind
  const factNames = isApiKind(kind) ? [] : serverNames
  const flagNames = [
    ...Object.keys(template.manifest.flags ?? {}),
    SERVER_SELECTION,
    SINGLE_SELECTION,
    // The plan may or may not hold an sdk; only the packages that read it vary (ADR 0020 K3).
    ...(isApiKind(kind) || kind === 'sdk' ? [SDK_SELECTION] : []),
    ...(kind === 'serverless' ? [FRONTEND_SELECTION, FRONTENDS_SELECTION] : []),
    ...(kind === 'frontend' ? [FRONTENDS_SELECTION] : []),
    ...factNames.map((name) => SERVER_PREFIX + name),
  ]
  const contents = new Map<string, string>()
  const read = (file: string) => {
    let content = contents.get(file)
    if (content === undefined) {
      content = readFileSync(file, 'utf8')
      contents.set(file, content)
    }
    return content
  }

  const problems = new Set<string>(unprocessedProblems(template))
  const checked = new Map<string, Set<string>>()
  const names = new Map<string, string[]>()
  // `@nox` resolves to `nox` when selected, else to `x` negated, so both names enter the key.
  const projection = (content: string, selections: Record<string, boolean>) => {
    let raw = names.get(content)
    if (raw === undefined) {
      const found = [...content.matchAll(MARKER_NAME)].map((match) => match[1] as string)
      raw = [...new Set(found.flatMap((name) => [name, name.replace(/-(start|end)$/, '')]))]
      names.set(content, raw)
    }
    const value = (name: string) =>
      Object.hasOwn(selections, name) ? String(selections[name]) : '-'
    return raw.map((name) => `${value(name)}${value(name.slice(2))}`).join(',')
  }
  for (const capabilities of capabilityCombinations(template)) {
    const overlays = Object.entries(capabilities).flatMap(([kind, provider]) => {
      const overlay = template.overlays.get(`${kind}/${provider}`)
      return overlay === undefined ? [] : [overlay]
    })
    const files = filesFor(template, overlays)

    // A frontend runs once per type and once outside the four: one type at a time, not a switch
    // each, since a directory has one type (ADR 0022 S6).
    for (const type of kind === 'frontend' ? [null, ...FRONTEND_TYPES] : [null])
      for (let mask = 0; mask < 2 ** flagNames.length; mask++) {
        const switches: Record<string, boolean> = {}
        flagNames.forEach((name, index) => (switches[name] = (mask & (1 << index)) !== 0))
        const hasServer = switches[SERVER_SELECTION] === true
        const single = switches[SINGLE_SELECTION] === true
        // Single without a server cannot happen, and selectionsFor would make it split again.
        if (single && !hasServer) continue
        const facts = Object.fromEntries(
          factNames.map((name) => [name, switches[SERVER_PREFIX + name] === true]),
        )
        // A server selection cannot be on in a plan without a server.
        if (!hasServer && Object.values(facts).some(Boolean)) continue
        delete switches[SERVER_SELECTION]
        delete switches[SINGLE_SELECTION]
        const hasSdk = switches[SDK_SELECTION] === true
        delete switches[SDK_SELECTION]
        const frontend = kind === 'serverless' ? switches[FRONTEND_SELECTION] === true : undefined
        const several =
          (kind === 'serverless' || kind === 'frontend') && switches[FRONTENDS_SELECTION] === true
        // Several frontends cannot be on in a plan with none, nor beside no API package.
        if (several && kind === 'serverless' && frontend !== true) continue
        if (several && kind === 'frontend' && !hasServer) continue
        delete switches[FRONTEND_SELECTION]
        delete switches[FRONTENDS_SELECTION]
        for (const name of factNames) delete switches[SERVER_PREFIX + name]
        const selections = selectionsFor(
          template,
          switches,
          hasServer,
          single,
          capabilities,
          facts,
          frontend,
          several,
          hasSdk,
          type,
        )

        for (const file of files) {
          const where = relative(template.dir, file)
          const syntaxes = commentSyntaxesFor(file)
          if (syntaxes.length === 0 || inGeneratedDir(packagePath(template, overlays, file)))
            continue
          // A file's output depends only on the selections its markers name, so each projection
          // of the selections onto those names is checked once.
          const key = projection(read(file), selections)
          const seen = checked.get(file) ?? new Set<string>()
          checked.set(file, seen)
          if (seen.has(key)) continue
          seen.add(key)
          try {
            const output = applyMarkers(read(file), syntaxes, where, selections)
            const leftover = findLeftoverMarker(output, syntaxes[0])
            if (leftover !== null) problems.add(`${where}: leftover marker ${leftover}`)
          } catch (error) {
            if (!(error instanceof MarkerError)) throw error
            problems.add(error.message)
          }
        }
      }
  }
  return [...problems]
}
