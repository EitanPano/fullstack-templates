// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { e2eApiPort, e2eDatabaseUrl } from '../e2e/isolation' // @server:database
import { e2eApiPort } from '../e2e/isolation' // @noserver:database

describe('e2eApiPort', () => {
  it('is undefined when unset, empty or blank', () => {
    expect(e2eApiPort(undefined)).toBeUndefined()
    expect(e2eApiPort('')).toBeUndefined()
    expect(e2eApiPort('   ')).toBeUndefined()
  })

  it('reads a port, trimmed', () => {
    expect(e2eApiPort('4010')).toBe(4010)
    expect(e2eApiPort(' 1 ')).toBe(1)
    expect(e2eApiPort('65535')).toBe(65535)
  })

  it('refuses anything that is not an integer port', () => {
    for (const value of ['abc', '0', '65536', '40.5', '-1', '4010x', '1e3']) {
      expect(() => e2eApiPort(value)).toThrow(/E2E_API_PORT/)
    }
  })
})
// @server:database-start

const DEFAULT = 'postgres://app:app@127.0.0.1:5432/app_e2e'

describe('e2eDatabaseUrl', () => {
  it('takes the default when unset or blank, and an explicit URL as given', () => {
    expect(e2eDatabaseUrl(undefined, DEFAULT)).toBe(DEFAULT)
    expect(e2eDatabaseUrl('  ', DEFAULT)).toBe(DEFAULT)
    expect(e2eDatabaseUrl('postgres://u:p@db/other_e2e', DEFAULT)).toBe('postgres://u:p@db/other_e2e')
  })

  it('puts the port in the default name, keeping user, host and query', () => {
    expect(e2eDatabaseUrl(undefined, DEFAULT, 4010)).toBe(
      'postgres://app:app@127.0.0.1:5432/app_4010_e2e',
    )
    expect(
      e2eDatabaseUrl(undefined, 'postgres://u:p@db.example:5433/app_e2e?sslmode=disable', 4010),
    ).toBe('postgres://u:p@db.example:5433/app_4010_e2e?sslmode=disable')
  })

  it('lets an explicit URL win over the port', () => {
    expect(e2eDatabaseUrl('postgres://u:p@db/mine_e2e', DEFAULT, 4010)).toBe(
      'postgres://u:p@db/mine_e2e',
    )
  })

  it('refuses a database that is not an e2e one', () => {
    for (const name of ['app', 'appe2e', 'app_e2e_old']) {
      expect(() => e2eDatabaseUrl(`postgres://u:p@h/${name}`, DEFAULT)).toThrow(/ending in _e2e/)
    }
    expect(() => e2eDatabaseUrl(undefined, 'postgres://u:p@h/app', 4010)).toThrow(/ending in _e2e/)
    expect(() => e2eDatabaseUrl('not a url', DEFAULT)).toThrow(/ending in _e2e/)
  })
})
// @server:database-end
