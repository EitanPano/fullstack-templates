import { screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { DISPLAY_NAME } from '@/core/config/constants'
import { renderWithApp } from '@/testing/render'
import { Page } from '@/testing/stubs'

import AppHeader from './app-header.vue'

const routes = [
  { path: '/', component: Page },
  { path: '/elsewhere', component: Page },
]
const NAV = [
  { path: '/', labelKey: 'nav.home' },
  { path: '/elsewhere', labelKey: 'theme.light' },
]

// What this build's header holds, each on a marked line: the user menu with the server's auth,
// else the theme menu inline.
const HEADER: { userMenu?: true } = {
  userMenu: true, // @server:auth
}
const CONTROL = HEADER.userMenu ? 'Account menu' : 'Theme'

async function open(route = '/') {
  return renderWithApp(AppHeader, { routes, route, props: { nav: NAV } })
}

describe('AppHeader', () => {
  it('is the banner, the brand first: the display name linking home', async () => {
    await open()

    const banner = screen.getByRole('banner')
    const brand = within(banner).getAllByRole('link')[0]
    expect(brand).toHaveTextContent(DISPLAY_NAME)
    expect(brand).toHaveAttribute('href', '/')
    expect(brand).toHaveClass('header__brand')
  })

  // @nosidenav-start
  it('holds the main navigation with the entries of the nav table', async () => {
    await open()

    const nav = within(screen.getByRole('banner')).getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/elsewhere',
    ])
  })
  // @nosidenav-end

  // @sidenav-start
  it('holds no navigation: the side nav does', async () => {
    await open()

    expect(within(screen.getByRole('banner')).queryByRole('navigation')).toBeNull()
  })
  // @sidenav-end

  // @server:auth-start
  it('holds the user menu, and the theme only inside it', async () => {
    await open()

    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('button', { name: 'Account menu' })).toBeInTheDocument()
    expect(within(banner).queryByRole('button', { name: 'Theme' })).toBeNull()
    expect(within(banner).queryByRole('button', { name: 'Language' })).toBeNull()
  })
  // @server:auth-end

  // @noserver:auth-start
  it('holds the theme menu inline, and no user menu', async () => {
    await open()

    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('button', { name: 'Theme' })).toBeInTheDocument()
    expect(within(banner).queryByRole('button', { name: /Account menu/ })).toBeNull()
  })
  // @noserver:auth-end

  it('puts the controls after the brand', async () => {
    await open()

    const brand = screen.getByRole('link', { name: DISPLAY_NAME })
    const control = screen.getByRole('button', { name: CONTROL })
    expect(brand.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // @pwa-start
  it('puts the install button, once offered, before the other controls', async () => {
    await open()
    const event = new Event('beforeinstallprompt', { cancelable: true })
    Object.assign(event, { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: 'accepted' }) })
    window.dispatchEvent(event)

    const install = await screen.findByRole('button', { name: 'Install app' })
    const control = screen.getByRole('button', { name: CONTROL })
    expect(install.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  // @pwa-end

  it('opens the menu in the Navigation sheet from Open navigation', async () => {
    await open()
    const button = screen.getByRole('button', { name: 'Open navigation' })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(button)

    const sheet = await screen.findByRole('dialog', { name: 'Navigation' })
    expect(within(sheet).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/elsewhere',
    ])
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes the sheet when an entry is chosen, the current one included', async () => {
    const { router } = await open()
    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const sheet = await screen.findByRole('dialog', { name: 'Navigation' })

    await userEvent.click(within(sheet).getByRole('link', { name: 'Light' }))

    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(router.currentRoute.value.path).toBe('/elsewhere')

    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const again = await screen.findByRole('dialog', { name: 'Navigation' })
    await userEvent.click(within(again).getByRole('link', { name: 'Light' }))

    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})
