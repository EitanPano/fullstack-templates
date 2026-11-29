import { screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { installInterceptors } from '@/core/interceptors/http.provider'
import { hasSessionHint, setSessionHint } from '@/core/providers/session'
import { useAuthStore } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { useThemeStore } from '@/store/theme.store'
import { envelope, USER } from '@/testing/auth-fixtures'
import { renderWithApp } from '@/testing/render'
import { stubApi } from '@/testing/stub-api'
import { Page } from '@/testing/stubs'

import AppUserMenu from './app-user-menu.vue'
import { PARTS } from './parts'

const routes = [
  { path: '/', component: Page },
  { path: '/profile', component: Page },
  { path: '/settings', component: Page },
  { path: '/auth/login', component: Page },
  { path: '/auth/signup', component: Page },
]

const SIGNED_IN = { auth: { user: USER } }
// The language group is there with the i18n flag (parts.ts).
const LANGUAGE = PARTS.language ? ['Language', 'English', 'עברית'] : []

// The menu's entries in order, read as a user meets them: labels, items and radio items.
function entries(menu: HTMLElement): string[] {
  return [...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"], .dropdown-menu__label')]
    .map((element) => element.textContent.trim())
    .filter((text) => text !== '')
}

async function openMenu(name: string | RegExp = 'Account menu'): Promise<HTMLElement> {
  await userEvent.click(screen.getByRole('button', { name }))
  return screen.findByRole('menu')
}

describe('AppUserMenu', () => {
  beforeAll(() => {
    installInterceptors()
  })

  beforeEach(() => {
    localStorage.clear()
  })

  it('signed out: a button named Account menu with Login, Signup, Theme and Language', async () => {
    await renderWithApp(AppUserMenu, { routes })

    const menu = await openMenu()

    expect(entries(menu)).toEqual(['Login', 'Signup', 'Theme', 'Light', 'Dark', 'System', ...LANGUAGE])
    expect(within(menu).getByRole('menuitem', { name: 'Login' })).toHaveAttribute(
      'href',
      '/auth/login',
    )
    expect(within(menu).getByRole('menuitem', { name: 'Signup' })).toHaveAttribute(
      'href',
      '/auth/signup',
    )
    expect(within(menu).queryByRole('menuitem', { name: 'Logout' })).toBeNull()
  })

  it('signed in: named with the initials it shows, the email, Theme, Language and Logout', async () => {
    await renderWithApp(AppUserMenu, { routes, initialState: SIGNED_IN })

    const trigger = screen.getByRole('button', { name: 'Account menu, AD' })
    expect(trigger).toHaveTextContent('AD')
    const menu = await openMenu('Account menu, AD')

    expect(entries(menu)).toEqual([
      USER.email,
      'Theme',
      'Light',
      'Dark',
      'System',
      ...LANGUAGE,
      'Logout',
    ])
    expect(within(menu).queryByRole('menuitem', { name: 'Login' })).toBeNull()
    expect(within(menu).queryByRole('menuitem', { name: 'Settings' })).toBeNull()
  })

  it('lists Settings after the email only when it receives a settings route', async () => {
    await renderWithApp(AppUserMenu, {
      routes,
      initialState: SIGNED_IN,
      props: { settingsTo: '/settings' },
    })

    const menu = await openMenu('Account menu, AD')

    expect(entries(menu).slice(0, 3)).toEqual([USER.email, 'Settings', 'Theme'])
    expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    )
  })

  it('leaves Settings out signed out, even with a settings route', async () => {
    await renderWithApp(AppUserMenu, { routes, props: { settingsTo: '/settings' } })

    const menu = await openMenu()

    expect(within(menu).queryByRole('menuitem', { name: 'Settings' })).toBeNull()
  })

  it('checks the current theme and sets the one chosen', async () => {
    await renderWithApp(AppUserMenu, { routes })
    useThemeStore().set('light')

    const menu = await openMenu()
    const theme = within(menu).getByRole('group', { name: 'Theme' })
    expect(within(theme).getByRole('menuitemradio', { name: 'Light' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await userEvent.click(within(theme).getByRole('menuitemradio', { name: 'Dark' }))

    expect(useThemeStore().choice).toBe('dark')
  })

  it('logs out through the API from Logout, clears the hint and goes home', async () => {
    setSessionHint()
    stubApi({ 'POST /api/auth/logout': new Response(null, { status: 204 }) })
    const { router } = await renderWithApp(AppUserMenu, {
      routes,
      route: '/profile',
      initialState: SIGNED_IN,
    })
    const menu = await openMenu('Account menu, AD')

    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Logout' }))

    await expect.poll(() => router.currentRoute.value.path).toBe('/')
    expect(useAuthStore().isLoggedIn).toBe(false)
    expect(hasSessionHint()).toBe(false)
    expect(await screen.findByRole('button', { name: 'Account menu' })).toBeInTheDocument()
  })

  it('stays signed in, on the page, when logout fails', async () => {
    setSessionHint()
    stubApi({ 'POST /api/auth/logout': envelope('internal', 500) })
    const { router } = await renderWithApp(AppUserMenu, {
      routes,
      route: '/profile',
      initialState: SIGNED_IN,
    })
    const menu = await openMenu('Account menu, AD')

    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Logout' }))

    await expect
      .poll(() => useNotificationStore().toasts.map((toast) => toast.messageKey))
      .toEqual(['errors.internal'])
    expect(router.currentRoute.value.path).toBe('/profile')
    expect(useAuthStore().isLoggedIn).toBe(true)
  })

  it('turns back to the signed-out button when the session is lost under it', async () => {
    await renderWithApp(AppUserMenu, { routes, initialState: SIGNED_IN })

    useAuthStore().forget()

    await vi.waitFor(() => {
      expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument()
    })
  })
})
