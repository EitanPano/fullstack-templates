// ADR 0023 P7: the provenance file names the isolated e2e suites and what each one starts. The
// harness reads the file line by line, so these tests assert on the emitted text too.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { loadCatalog } from '../lib/catalog'
import { generate } from '../lib/generate'
import { resolveRequest, type RequestInput } from '../lib/plan'
import { mergeEarlierPackages, type Provenance } from '../lib/provenance'
import { validateAgainst } from '../lib/schema'
import { FIXTURE, tempDir } from './helpers'

const catalog = loadCatalog(FIXTURE)
const SITE = 'frontend/mini-site'
const pair = (dir: string, template = SITE) => ({ dir, template })
const request = (extra: Partial<RequestInput>): RequestInput => ({
  name: 'Demo',
  flags: [],
  capabilities: [],
  skipPostGenerate: true,
  out: tempDir(),
  ...extra,
})

function generated(extra: Partial<RequestInput>) {
  const input = request(extra)
  generate(catalog, resolveRequest(catalog, input))
  const text = readFileSync(path.join(input.out, '.fullstack', 'catalog.yaml'), 'utf8')
  return { text, record: parse(text), lines: text.split('\n') }
}

// The text of one package's block: its key line up to the next key at the same indent.
function block(lines: string[], dir: string): string[] {
  const start = lines.indexOf(`  ${dir}:`)
  expect(start).toBeGreaterThan(-1)
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => /^ {0,2}\S/.test(line))
  return end === -1 ? rest : rest.slice(0, end)
}

// What the harness's line scan accepts: an inline list, or the key alone and then `- item` lines
// indented 4 or more spaces.
function scanList(lines: string[]): string[] | null {
  const at = lines.findIndex((line) => /^ {4}e2eDependsOn:/.test(line))
  if (at === -1) return null
  const inline = /^ {4}e2eDependsOn: \[(.*)\]$/.exec(lines[at] ?? '')
  if (inline)
    return (inline[1] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '')
  expect(lines[at]).toBe('    e2eDependsOn:')
  const items: string[] = []
  for (const line of lines.slice(at + 1)) {
    const item = /^ {4,}- (\S+)$/.exec(line)
    if (!item) break
    items.push(item[1] as string)
  }
  return items
}

describe('provenance e2e fields (ADR 0023 P7)', () => {
  test('a frontend beside a serverless API: isolated, depends on the API; the API has neither', () => {
    const { record, lines } = generated({
      stack: 'mini-site-fn',
      frontends: [pair('site'), pair('admin')],
    })
    for (const dir of ['site', 'admin']) {
      expect(record.packages[dir].e2eIsolated).toBe(true)
      expect(record.packages[dir].e2eDependsOn).toEqual(['serverless/mini-fn'])
      expect(block(lines, dir)).toContain('    e2eIsolated: true')
      expect(scanList(block(lines, dir))).toEqual(['serverless/mini-fn'])
    }
    const fn = record.packages['serverless/mini-fn']
    expect(fn.e2eIsolated).toBeUndefined()
    expect(fn.e2eDependsOn).toBeUndefined()
    expect(scanList(block(lines, 'serverless/mini-fn'))).toBeNull()
    expect(validateAgainst('provenance', record)).toEqual([])
  })

  test('a plan with no API package writes an inline empty list', () => {
    const { record, lines } = generated({ frontends: [pair('site')] })
    expect(record.packages.site.e2eIsolated).toBe(true)
    expect(record.packages.site.e2eDependsOn).toEqual([])
    expect(block(lines, 'site')).toContain('    e2eDependsOn: []')
    expect(scanList(block(lines, 'site'))).toEqual([])
  })

  test('an sdk beside a server depends on the server only', () => {
    const { record, lines } = generated({
      stack: 'mini',
      sdks: [pair('sdk-x', 'sdk/mini-sdk')],
    })
    expect(record.packages['sdk-x'].e2eDependsOn).toEqual(['backend'])
    expect(scanList(block(lines, 'sdk-x'))).toEqual(['backend'])
    expect(record.packages.backend.e2eDependsOn).toBeUndefined()
  })

  test('an sdk beside the Worker names the API and every frontend, in the harness line format', () => {
    const { record, lines, text } = generated({
      stack: 'mini-site-fn',
      frontends: [pair('site'), pair('admin')],
      sdks: [pair('sdk-x', 'sdk/mini-sdk')],
    })
    const expected = ['serverless/mini-fn', 'site', 'admin']
    expect(record.packages['sdk-x'].e2eDependsOn).toEqual(expected)
    const own = block(lines, 'sdk-x')
    expect(own).toContain('    e2eIsolated: true')
    expect(scanList(own)).toEqual(expected)
    // The key sits at exactly 4 spaces, as the harness scan expects.
    expect(text).toMatch(/^ {4}e2eDependsOn:/m)
    expect(validateAgainst('provenance', record)).toEqual([])
  })

  test('a one-item list also scans', () => {
    const { lines } = generated({ stack: 'mini-site-fn', frontends: [pair('site')] })
    expect(scanList(block(lines, 'site'))).toEqual(['serverless/mini-fn'])
  })

  test('the schema accepts both fields and refuses a wrong type', () => {
    const { record } = generated({ frontends: [pair('site')] })
    expect(validateAgainst('provenance', record)).toEqual([])
    record.packages.site.e2eIsolated = 'yes'
    expect(validateAgainst('provenance', record)).not.toEqual([])
    record.packages.site.e2eIsolated = true
    record.packages.site.e2eDependsOn = 'backend'
    expect(validateAgainst('provenance', record)).not.toEqual([])
  })
})

// A rerun that adds a package leaves the earlier ones recorded as they were, with one exception.
describe('mergeEarlierPackages (ADR 0023 P7)', () => {
  const record = (template: string, e2eDependsOn?: string[]): Provenance['packages'][string] => ({
    template,
    version: '1.0.0',
    flags: {},
    capabilities: {},
    commands: {},
    ...(e2eDependsOn === undefined ? {} : { e2eIsolated: true as const, e2eDependsOn }),
  })
  const worker = record('serverless/mini-fn')

  test('an earlier sdk beside a serverless API gains the frontend a rerun adds', () => {
    const earlier = {
      'serverless/mini-fn': worker,
      site: record(SITE, ['serverless/mini-fn']),
      'sdk-chat': record('sdk/mini-sdk', ['serverless/mini-fn', 'site']),
    }
    const merged = mergeEarlierPackages(earlier, {
      admin: record(SITE, ['serverless/mini-fn']),
    })
    expect(merged['sdk-chat']?.e2eDependsOn).toEqual(['serverless/mini-fn', 'site', 'admin'])
    expect(merged.site).toBe(earlier.site)
    expect(Object.keys(merged)).toEqual(['serverless/mini-fn', 'site', 'sdk-chat', 'admin'])
    // The earlier record itself is not rewritten.
    expect(earlier['sdk-chat'].e2eDependsOn).toEqual(['serverless/mini-fn', 'site'])
  })

  test('a hand-edited list is kept, a package generated again is replaced, a server changes nothing', () => {
    const edited = record('sdk/mini-sdk', ['serverless/mini-fn', 'site', 'admin'])
    const again = mergeEarlierPackages(
      { 'serverless/mini-fn': worker, 'sdk-chat': edited, site: record(SITE, ['site-old']) },
      { site: record(SITE, ['serverless/mini-fn']), admin: record(SITE, ['serverless/mini-fn']) },
    )
    expect(again['sdk-chat']?.e2eDependsOn).toEqual(['serverless/mini-fn', 'site', 'admin'])
    expect(again.site?.e2eDependsOn).toEqual(['serverless/mini-fn'])
    const server = mergeEarlierPackages(
      { backend: record('server/mini-api'), 'sdk-chat': record('sdk/mini-sdk', ['backend']) },
      { app: record(SITE, ['backend']) },
    )
    expect(server['sdk-chat']?.e2eDependsOn).toEqual(['backend'])
    // An sdk recorded before the two fields existed stays without them.
    const old = mergeEarlierPackages(
      { 'serverless/mini-fn': worker, 'sdk-chat': record('sdk/mini-sdk') },
      { admin: record(SITE, ['serverless/mini-fn']) },
    )
    expect(old['sdk-chat']?.e2eDependsOn).toBeUndefined()
    expect(mergeEarlierPackages(undefined, { site: record(SITE, []) })).toEqual({
      site: record(SITE, []),
    })
  })
})
