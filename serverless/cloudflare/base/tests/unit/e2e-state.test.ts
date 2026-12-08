// e2e-state (lib): which folder `e2e:db` rebuilds. Without `--persist-to` it is `.e2e-state`, as
// before; with it, that folder alone, a relative path taken from the package root.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { clearState, stateFolder } from '../../scripts/lib/e2e-state.mjs'

const root = path.resolve('/package/root')

describe('stateFolder', () => {
  it('is .e2e-state in the package when no option is given', () => {
    expect(stateFolder([], root)).toBe(path.join(root, '.e2e-state'))
    expect(stateFolder(['--other', 'x'], root)).toBe(path.join(root, '.e2e-state'))
  })

  it('takes --persist-to relative to the package root', () => {
    expect(stateFolder(['--persist-to', '.e2e-state/p8790/state'], root)).toBe(
      path.join(root, '.e2e-state/p8790/state'),
    )
  })

  it('keeps an absolute --persist-to as given', () => {
    const absolute = path.resolve('/elsewhere/state')

    expect(stateFolder(['--persist-to', absolute], root)).toBe(absolute)
  })

  it('refuses --persist-to without a value, so nothing is deleted by guess', () => {
    expect(() => stateFolder(['--persist-to'], root)).toThrow(/--persist-to needs a folder/)
    expect(() => stateFolder(['--persist-to', '  '], root)).toThrow(/--persist-to needs a folder/)
  })
})

describe('clearState', () => {
  const scratches: string[] = []
  afterEach(() => {
    for (const folder of scratches.splice(0)) rmSync(folder, { recursive: true, force: true })
  })
  function populated() {
    const folder = mkdtempSync(path.join(tmpdir(), 'e2e-state-'))
    scratches.push(folder)
    for (const part of ['v3', 'p8790/state', 'p8791/dist', 'pending']) {
      mkdirSync(path.join(folder, part), { recursive: true })
      writeFileSync(path.join(folder, part, 'f'), 'x')
    }
    return folder
  }

  it('removes the default folder’s own state and keeps the isolated suites’ p<port> folders', () => {
    const folder = populated()

    clearState(folder, true)

    expect(existsSync(path.join(folder, 'v3'))).toBe(false)
    expect(existsSync(path.join(folder, 'pending'))).toBe(false)
    expect(existsSync(path.join(folder, 'p8790/state/f'))).toBe(true)
    expect(existsSync(path.join(folder, 'p8791/dist/f'))).toBe(true)
  })

  it('removes a named folder whole, and a missing default folder is no error', () => {
    const folder = populated()

    clearState(path.join(folder, 'p8790/state'), false)
    clearState(path.join(folder, 'absent'), true)

    expect(existsSync(path.join(folder, 'p8790/state'))).toBe(false)
    expect(existsSync(path.join(folder, 'v3/f'))).toBe(true)
  })
})
