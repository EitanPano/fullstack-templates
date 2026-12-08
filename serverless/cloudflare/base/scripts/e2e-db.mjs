// e2e-db belongs: rebuilding the e2e database from nothing. It deletes `.e2e-state` and applies
// the migrations into it; `start` reads that folder and `dev` never does. The folder is the
// package's, wherever the script is started from; the `p<port>/` folders of isolated suites inside it stay.
// `--persist-to <dir>` (a relative path is relative to the package root) rebuilds that folder alone:
// a suite that runs beside another gives its own, with the same `--persist-to` for `start`.
// It does not belong: seeding product data (a journey creates its own through the API).
import { clearState, stateFolder } from './lib/e2e-state.mjs'
import { root, wranglerSync } from './lib/wrangler.mjs'

const args = process.argv.slice(2)
let state
try {
  state = stateFolder(args, root)
} catch (error) {
  process.stderr.write(`e2e-db: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(2)
}

clearState(state, !args.includes('--persist-to'))
process.exit(wranglerSync(['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', state]))
