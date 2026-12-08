// E2E_API_PORT runs this suite beside the suites of other packages (ADR 0023): the API starts on
// that port, with a database or state of its own. Blank counts as unset; anything that is not a
// port from 1 to 65535 is refused.
export function e2eApiPort(raw: string | undefined): number | undefined {
  const value = raw?.trim()
  if (!value) return undefined
  const port = Number(value)
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(`E2E_API_PORT must be a port from 1 to 65535, not "${value}"`)
  }
  return port
}
// @server:database-start

// The browser-test database (app_e2e), never the development one. E2E_DATABASE_URL overrides it,
// and anything that is not a *_e2e database is refused. With `apiPort` the default takes the port
// into its name, `app_e2e` -> `app_<port>_e2e`, so each suite has a database of its own; an
// explicit URL is used as given.
export function e2eDatabaseUrl(
  configured: string | undefined,
  fallback: string,
  apiPort?: number,
): string {
  const url =
    configured?.trim() ||
    (apiPort === undefined
      ? fallback
      : fallback.replace(/^([^?#]*\/[^/?#]*)_e2e(?=[?#]|$)/, `$1_${String(apiPort)}_e2e`))
  let name: string
  try {
    name = new URL(url).pathname.replace(/^\//, '')
  } catch {
    name = '(not a URL)'
  }
  if (!name.endsWith('_e2e')) {
    throw new Error(`E2E_DATABASE_URL must name a database ending in _e2e, not "${name}"`)
  }
  return url
}
// @server:database-end
