'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import * as authApi from '@/services/auth'
import { call } from '@/services/call'
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  setSessionCookies,
} from '@/core/auth/cookies'
import { safeNextPath } from '@/core/auth/next-path'
import { refreshTokens } from '@/core/auth/refresh'
import { LOGIN_PATH } from '@/core/auth/session'
import { action } from '@/core/actions/safe-action'

import { LOGIN_COPY, SIGNUP_COPY } from './auth.copy'
import { loginSchema, signupSchema } from './auth.form'

// The API's tokens go into this server's own cookies (core/auth/cookies.ts); the browser never
// holds them in JavaScript. A success redirects, so these actions return data only on failure.
export const login = action.inputSchema(loginSchema).action(async ({ parsedInput }) => {
  const { email, password, next } = parsedInput
  const session = await call(authApi.login({ email, password }), LOGIN_COPY, { schema: loginSchema })
  setSessionCookies(await cookies(), session.tokens)
  redirect(safeNextPath(next))
})

export const signup = action.inputSchema(signupSchema).action(async ({ parsedInput }) => {
  const { email, password, next } = parsedInput
  const session = await call(authApi.signup({ email, password }), SIGNUP_COPY, {
    schema: signupSchema,
    fields: { conflict: 'email' },
  })
  setSessionCookies(await cookies(), session.tokens)
  redirect(safeNextPath(next))
})

// Revokes the session at the API, then clears the cookies whatever the API said: a visitor who
// asked to log out is signed out here even if the server session lives until it expires. When
// only the refresh cookie is left (the access cookie expired), one refresh gets a token that can
// revoke the session; skipping it would leave the refresh session alive for its 30 days.
export const logout = action.action(async () => {
  const jar = await cookies()
  let accessToken = jar.get(ACCESS_COOKIE)?.value
  const refreshToken = jar.get(REFRESH_COOKIE)?.value
  if (!accessToken && refreshToken) {
    const outcome = await refreshTokens(refreshToken, await headers())
    if (outcome.kind === 'rotated') accessToken = outcome.tokens.accessToken
  }
  if (accessToken) {
    try {
      await call(authApi.logout(accessToken))
    } catch (error) {
      console.error('[auth] logout could not revoke the session', error)
    }
  }
  clearSessionCookies(jar)
  redirect(LOGIN_PATH)
})
