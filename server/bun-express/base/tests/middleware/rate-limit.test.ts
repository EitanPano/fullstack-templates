import { afterEach, describe, expect, it, setSystemTime, spyOn } from 'bun:test'
import express from 'express'
import type { Request } from 'express'
import request from 'supertest'

import * as cache from '../../src/services/cache'
import { errorHandler } from '../../src/middleware/error-handler'
import {
  byBodyPath,
  byBodyString,
  byIp,
  rateLimit,
  rateLimitSubject,
  scaledLimit,
} from '../../src/middleware/rate-limit'

type Body = { error: { code: string } }

afterEach(() => {
  setSystemTime()
})

function probe(options: Parameters<typeof rateLimit>[0]) {
  const app = express()
  app.set('trust proxy', true)
  app.use(express.json({ limit: '2mb' }))
  app.post('/hit', rateLimit(options), (_req, res) => {
    res.json({ ok: true })
  })
  app.use(errorHandler)
  return app
}

describe('rateLimit', () => {
  it('answers 200 under the limit and 429 past it with Retry-After', async () => {
    const app = probe({ name: 't-limit', limit: 2, window: '1m', key: byIp })

    expect((await request(app).post('/hit')).status).toBe(200)
    expect((await request(app).post('/hit')).status).toBe(200)
    const res = await request(app).post('/hit')

    expect(res.status).toBe(429)
    expect((res.body as Body).error.code).toBe('rate_limited')
    expect(res.headers['retry-after']).toBe('60')
  })

  it('lets requests through again once the window has passed', async () => {
    const app = probe({ name: 't-window', limit: 1, window: '1m', key: byIp })
    const start = Date.now()
    setSystemTime(new Date(start))
    await request(app).post('/hit')
    expect((await request(app).post('/hit')).status).toBe(429)

    setSystemTime(new Date(start + 61_000))

    expect((await request(app).post('/hit')).status).toBe(200)
  })

  it('counts different subjects separately', async () => {
    const app = probe({ name: 't-subjects', limit: 1, window: '1m', key: byIp })

    expect((await request(app).post('/hit').set('x-forwarded-for', '1.1.1.1')).status).toBe(200)
    expect((await request(app).post('/hit').set('x-forwarded-for', '2.2.2.2')).status).toBe(200)
    expect((await request(app).post('/hit').set('x-forwarded-for', '1.1.1.1')).status).toBe(429)
  })

  it('never limits when the key is undefined', async () => {
    const app = probe({ name: 't-skip', limit: 1, window: '1m', key: () => undefined })

    for (let i = 0; i < 3; i++) expect((await request(app).post('/hit')).status).toBe(200)
  })

  it('multiplies the limit by the scale', async () => {
    const app = probe({ name: 't-scale', limit: 2, scale: 3, window: '1m', key: byIp })

    for (let i = 0; i < 6; i++) expect((await request(app).post('/hit')).status).toBe(200)
    expect((await request(app).post('/hit')).status).toBe(429)
  })
})

describe('scaledLimit', () => {
  it('refuses a scale below 1, above 1000 or not finite, so no value disables limiting', () => {
    for (const bad of [0, 0.5, -1, 1001, 1e300, Infinity, NaN]) {
      expect(() => scaledLimit(10, bad)).toThrow(/scale/)
    }
  })

  it('leaves the limit alone at scale 1 and multiplies it above', () => {
    expect(scaledLimit(10, 1)).toBe(10)
    expect(scaledLimit(10, 25)).toBe(250)
  })

  it('rounds a fractional result up, so a scale never lowers a limit', () => {
    expect(scaledLimit(5, 1.5)).toBe(8)
    expect(scaledLimit(1, 1.2)).toBe(2)
    expect(scaledLimit(10, 1.1)).toBe(11)
  })
})

describe('rateLimit by IPv6 subnet', () => {
  it('shares one bucket across a /64 and not with another /64', async () => {
    const app = probe({ name: 't-v6', limit: 1, window: '1m', key: byIp })
    const from = (address: string) => request(app).post('/hit').set('x-forwarded-for', address)

    expect((await from('2001:db8:1:2::1')).status).toBe(200)
    expect((await from('2001:db8:1:2:aaaa::2')).status).toBe(429)
    expect((await from('2001:db8:1:3::1')).status).toBe(200)
  })
})

describe('rateLimitSubject', () => {
  it('leaves an IPv4 address unchanged', () => {
    expect(rateLimitSubject('203.0.113.5')).toBe('203.0.113.5')
  })

  it('maps an IPv4-mapped IPv6 address to its IPv4', () => {
    expect(rateLimitSubject('::ffff:203.0.113.5')).toBe('203.0.113.5')
  })

  it('maps any other IPv6 address to its canonical /64, dropping a zone index', () => {
    expect(rateLimitSubject('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe('2001:db8:1:2::/64')
    expect(rateLimitSubject('2001:DB8:0001:0002::1%eth0')).toBe('2001:db8:1:2::/64')
    expect(rateLimitSubject('::1')).toBe('::/64')
    expect(rateLimitSubject('2001:db8:0:0:5::1')).toBe('2001:db8::/64')
    expect(rateLimitSubject('1:0:0:2:3::4')).toBe('1:0:0:2::/64')
    expect(rateLimitSubject('::ffff:cb00:7105')).toBe('203.0.113.5')
  })

  it('leaves something that is not an address unchanged', () => {
    expect(rateLimitSubject('unknown')).toBe('unknown')
  })
})

describe('rateLimit keys', () => {
  it('hashes the subject so a 1 MB email yields a bounded key', async () => {
    const incr = spyOn(cache, 'incr')
    const app = probe({ name: 't-key', limit: 5, window: '1m', key: byBodyString('email') })

    const res = await request(app)
      .post('/hit')
      .send({ email: `${'a'.repeat(1_000_000)}@x.io` })

    expect(res.status).toBe(200)
    const keys = incr.mock.calls.map((call) => call[0])
    incr.mockRestore()
    expect(keys).toHaveLength(1)
    expect(keys[0]).toMatch(/^rl:[^:]+:[0-9a-f]{64}$/)
  })

  it('counts two spellings of one email as one subject', async () => {
    const app = probe({ name: 't-spelling', limit: 1, window: '1m', key: byBodyString('email') })

    expect((await request(app).post('/hit').send({ email: 'Ada@Example.com' })).status).toBe(200)
    expect((await request(app).post('/hit').send({ email: '  ada@example.COM ' })).status).toBe(429)
  })
})

describe('byBodyString', () => {
  const read = (body: unknown) => byBodyString('email')({ body } as Request)

  it('trims and lower-cases a string field', () => {
    expect(read({ email: '  Ada@Example.COM ' })).toBe('ada@example.com')
  })

  it('returns undefined for a missing or non-string field and for a non-object body', () => {
    expect(read({})).toBeUndefined()
    expect(read({ email: 5 })).toBeUndefined()
    expect(read('text')).toBeUndefined()
    expect(read(undefined)).toBeUndefined()
    expect(read(null)).toBeUndefined()
  })
})

describe('byBodyPath', () => {
  const read = (body: unknown) => byBodyPath('target', 'value')({ body } as Request)

  it('reads a nested string, trimmed and lower-cased', () => {
    expect(read({ target: { type: 'email', value: ' Ada@Example.COM ' } })).toBe('ada@example.com')
  })

  it('returns undefined for a missing path, a non-string leaf and a non-object body', () => {
    expect(read({})).toBeUndefined()
    expect(read({ target: {} })).toBeUndefined()
    expect(read({ target: { value: 5 } })).toBeUndefined()
    expect(read({ target: 'x' })).toBeUndefined()
    expect(read('text')).toBeUndefined()
    expect(read(undefined)).toBeUndefined()
  })
})
