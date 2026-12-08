// e2e-state (lib) belongs: choosing the folder `e2e:db` rebuilds, from the script's arguments, and emptying it.
// It does not belong: migrating it (e2e-db.mjs).
import { existsSync, readdirSync, rmSync } from 'node:fs'
import path from 'node:path'

/**
 * `--persist-to <dir>` names the folder (relative: from the package root); without it, `.e2e-state`.
 * @param {string[]} args
 * @param {string} root
 * @returns {string}
 */
export function stateFolder(args, root) {
  const at = args.indexOf('--persist-to')
  if (at === -1) return path.join(root, '.e2e-state')
  const given = args[at + 1]?.trim()
  if (!given) throw new Error('--persist-to needs a folder')
  return path.resolve(root, given)
}

/**
 * Empties a state folder. The default `.e2e-state` also holds the isolated suites' own folders
 * (`p<port>/`), which another suite may be using at this moment: those stay.
 * @param {string} folder
 * @param {boolean} isDefault
 */
export function clearState(folder, isDefault) {
  if (!isDefault) {
    rmSync(folder, { recursive: true, force: true })
    return
  }
  if (!existsSync(folder)) return
  for (const entry of readdirSync(folder)) {
    if (/^p\d+$/.test(entry)) continue
    rmSync(path.join(folder, entry), { recursive: true, force: true })
  }
}
