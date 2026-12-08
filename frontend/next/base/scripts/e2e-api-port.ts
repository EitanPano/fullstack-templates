// The port a side-by-side e2e suite starts its API on (E2E_API_PORT), or undefined for the
// template's own port. A blank value (a CI variable exported empty) counts as unset; anything
// else must be an integer port, so a typo fails when the config loads, not as a refused connect.
export function e2eApiPort(configured: string | undefined): number | undefined {
  const value = configured?.trim()
  if (!value) return undefined
  const port = Number(value)
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(`E2E_API_PORT must be an integer port from 1 to 65535, not "${value}"`)
  }
  return port
}
