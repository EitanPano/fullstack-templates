// The URL the e2e API connects to. A blank E2E_DATABASE_URL (an unset CI variable exported
// empty) must not reach the API: outside production it would fall back to the development
// database and the suite would write its accounts there. So a blank takes the default, and
// anything whose database is not `*_e2e` is refused before a server starts. A `dbname` query
// parameter is refused too: a driver lets it override the path, so a URL could name an e2e
// database in its path and connect to another.
export function e2eDatabaseUrl(
  configured: string | undefined,
  fallback: string,
  apiPort?: number,
): string {
  const url = configured?.trim() || withPort(fallback, apiPort)
  let name: string
  let override = false
  try {
    const parsed = new URL(url)
    name = parsed.pathname.replace(/^\//, '')
    override = parsed.searchParams.has('dbname')
  } catch {
    name = '(not a URL)'
  }
  if (override) {
    throw new Error('E2E_DATABASE_URL must not carry a dbname query: the path names the database')
  }
  if (!name.endsWith('_e2e')) {
    throw new Error(
      `E2E_DATABASE_URL must name a database ending in _e2e, not "${name}": the e2e suite must never touch the development database`,
    )
  }
  return url
}

// A suite that runs beside another (E2E_API_PORT) gets its own database, so the two never truncate
// each other's rows: `app_e2e` becomes `app_4010_e2e`. Only the default is derived; the query
// string stays as it is, and a name that does not end in _e2e is left for the guard to refuse.
function withPort(url: string, apiPort: number | undefined): string {
  if (apiPort === undefined) return url
  const cut = url.search(/[?#]/)
  const head = cut < 0 ? url : url.slice(0, cut)
  return head.replace(/_e2e$/, `_${String(apiPort)}_e2e`) + (cut < 0 ? '' : url.slice(cut))
}
