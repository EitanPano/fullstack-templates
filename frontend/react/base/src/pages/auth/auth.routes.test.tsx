import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { USER, envelope } from '@/testing/auth-fixtures'
import { renderRoutes } from '@/testing/render-routes'
import { stubApi } from '@/testing/stub-api'

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe('the auth routes', () => {
  it('renders the login screen for a visitor, without the header', async () => {
    stubApi({ 'GET /api/user/me': () => envelope('unauthenticated', 401) })

    renderRoutes({ initialEntries: ['/login'] })

    expect(await screen.findByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Skip to content' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Account menu/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(1)
  })

  it('renders the signup screen for a visitor', async () => {
    stubApi({ 'GET /api/user/me': () => envelope('unauthenticated', 401) })

    renderRoutes({ initialEntries: ['/signup'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Signup' }),
    ).toBeInTheDocument()
  })

  it.each(['/login', '/signup'])('keeps a signed-in account out of %s', async (path) => {
    stubApi({ 'GET /api/user/me': Response.json(USER) })

    const { router } = renderRoutes({ initialEntries: [path] })

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/')
    })
  })

  it('shows the auth skeleton, without the header, while the first loader runs', async () => {
    let release: (response: Response) => void = () => undefined
    stubApi({
      'GET /api/user/me': () =>
        new Promise<Response>((resolve) => {
          release = resolve
        }),
    })

    renderRoutes({ initialEntries: ['/login'] })

    expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Skip to content' })).not.toBeInTheDocument()

    release(envelope('unauthenticated', 401))

    expect(await screen.findByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Loading' })).not.toBeInTheDocument()
  })
})
