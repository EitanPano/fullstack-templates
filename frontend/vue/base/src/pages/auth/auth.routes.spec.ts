import { describe, expect, it } from 'vitest'

import { authGuard } from '@/core/guards/auth.guard'
import { guestGuard } from '@/core/guards/guest.guard'

import routes from './auth.routes'

const group = routes[0]
const children = group?.children ?? []
const byPath = (path: string) => children.find((route) => route.path === path)

describe('auth routes', () => {
  it('is one group at /auth: its frame, with the screens as children', () => {
    expect(routes).toHaveLength(1)
    expect(group?.path).toBe('/auth')
    expect(typeof group?.component).toBe('function')
    expect(children.map((route) => route.path)).toEqual(['', 'login', 'signup', 'verify-otp'])
  })

  it('sends the bare /auth to login', () => {
    expect(byPath('')?.redirect).toBe('/auth/login')
  })

  it('keeps login and signup for visitors, titled', () => {
    expect(byPath('login')?.beforeEnter).toBe(guestGuard)
    expect(byPath('login')?.meta?.titleKey).toBe('auth.login.title')
    expect(byPath('signup')?.beforeEnter).toBe(guestGuard)
    expect(byPath('signup')?.meta?.titleKey).toBe('auth.signup.title')
  })

  it('puts verify-otp behind authGuard: the OTP calls need a session', () => {
    expect(byPath('verify-otp')?.beforeEnter).toBe(authGuard)
    expect(byPath('verify-otp')?.meta?.titleKey).toBe('auth.otp.title')
  })

  it('loads the frame and every page lazily', () => {
    for (const route of children.filter((entry) => entry.redirect === undefined)) {
      expect(typeof route.component).toBe('function')
    }
  })
})
