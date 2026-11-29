import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearSessionHint, hasSessionHint, setSessionHint } from '@/core/auth/session-hint'
import { AppUserMenu } from '@/layout/app-user-menu/app-user-menu'
import { userApi } from '@/services/user.api'
import { createStore } from '@/store'
import { USER, envelope } from '@/testing/auth-fixtures'
import { renderInRouter } from '@/testing/render-in-router'
import { stubApi } from '@/testing/stub-api'

vi.mock('@/shared/components/toaster/toaster', () => ({ showWarningToast: vi.fn() }))
const { showWarningToast } = await import('@/shared/components/toaster/toaster')

beforeEach(() => {
  vi.mocked(showWarningToast).mockClear()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.restoreAllMocks()
  clearSessionHint()
})

// The visible text of each entry of the open menu, in order: labels, items and radio items.
function entries(menu: HTMLElement): string[] {
  const nodes = menu.querySelectorAll(
    '[role="menuitem"], [role="menuitemradio"], .dropdown-menu__label',
  )
  return [...nodes].map((node) => node.textContent)
}

async function signedIn(settingsTo?: string) {
  setSessionHint()
  const store = createStore()
  await store.dispatch(userApi.util.upsertQueryData('getMe', undefined, USER))
  renderInRouter(<AppUserMenu settingsTo={settingsTo} />, { store })
  await userEvent.click(await screen.findByRole('button', { name: 'Account menu, AD' }))
  return { store, menu: await screen.findByRole('menu') }
}

describe('UserMenu', () => {
  it('keeps the trigger size while the session loads, with no role to announce', () => {
    stubApi({ 'GET /api/user/me': () => new Promise<Response>(() => undefined) })
    const { container } = renderInRouter(<AppUserMenu />)

    expect(container.querySelector('.user-menu__skeleton')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows a visitor Login, Signup and the theme group, and no Logout', async () => {
    stubApi({ 'GET /api/user/me': () => envelope('unauthenticated', 401) })
    renderInRouter(<AppUserMenu />)

    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))
    const menu = await screen.findByRole('menu')

    expect(entries(menu)).toEqual(['Login', 'Signup', 'Theme', 'Light', 'Dark', 'System'])
    expect(within(menu).getByRole('menuitem', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(within(menu).getByRole('menuitem', { name: 'Signup' })).toHaveAttribute(
      'href',
      '/signup',
    )
    expect(within(menu).getByRole('group', { name: 'Theme' })).toBeInTheDocument()
    expect(within(menu).queryByRole('menuitem', { name: 'Logout' })).not.toBeInTheDocument()
  })

  it('treats a failed session read as a visitor', async () => {
    stubApi({ 'GET /api/user/me': () => envelope('internal', 500) })
    renderInRouter(<AppUserMenu />)

    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))

    expect(await screen.findByRole('menuitem', { name: 'Login' })).toBeInTheDocument()
  })

  it('shows an account its email, the theme group and Logout, and no Settings', async () => {
    const { menu } = await signedIn()

    expect(entries(menu)).toEqual([USER.email, 'Theme', 'Light', 'Dark', 'System', 'Logout'])
    expect(within(menu).queryByRole('menuitem', { name: 'Login' })).not.toBeInTheDocument()
    expect(within(menu).queryByRole('menuitem', { name: 'Settings' })).not.toBeInTheDocument()
  })

  it('keeps the email out of the trigger', async () => {
    stubApi({ 'GET /api/user/me': Response.json(USER) })
    renderInRouter(<AppUserMenu />)

    expect(await screen.findByRole('button', { name: 'Account menu, AD' })).toBeInTheDocument()
    expect(screen.queryByText(USER.email)).not.toBeInTheDocument()
  })

  it('lists Settings after the email when a settings route is passed', async () => {
    const { menu } = await signedIn('/settings')

    expect(entries(menu)).toEqual([
      USER.email,
      'Settings',
      'Theme',
      'Light',
      'Dark',
      'System',
      'Logout',
    ])
    expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    )
  })

  describe('Logout', () => {
    it('revokes the session, forgets the account and goes to login', async () => {
      const fetchMock = stubApi({ 'POST /api/auth/logout': new Response(null, { status: 204 }) })
      const { store } = await signedIn()

      await userEvent.click(screen.getByRole('menuitem', { name: 'Logout' }))

      await waitFor(() => {
        expect(screen.getByTestId('where')).toHaveTextContent('/login')
      })
      expect((fetchMock.mock.calls[0]?.[0] as Request).url).toContain('/api/auth/logout')
      expect(userApi.endpoints.getMe.select()(store.getState()).data).toBeUndefined()
      expect(hasSessionHint()).toBe(false)
      expect(showWarningToast).not.toHaveBeenCalled()
    })

    it('logs out here even when the API refuses to revoke', async () => {
      stubApi({ 'POST /api/auth/logout': () => envelope('internal', 500) })
      const { store } = await signedIn()

      await userEvent.click(screen.getByRole('menuitem', { name: 'Logout' }))

      await waitFor(() => {
        expect(screen.getByTestId('where')).toHaveTextContent('/login')
      })
      expect(userApi.endpoints.getMe.select()(store.getState()).data).toBeUndefined()
      expect(hasSessionHint()).toBe(false)
      expect(showWarningToast).toHaveBeenCalledWith(
        'Signed out here. The server could not be reached, so the session may still be open elsewhere.',
      )
    })
  })
})
