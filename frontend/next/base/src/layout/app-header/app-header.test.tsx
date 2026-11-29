import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AppHeader } from '@/layout/app-header/app-header'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))
// The user menu reads the session (an async Server Component); its own test covers it.
// @server:auth-start
vi.mock('@/layout/app-user-menu/app-user-menu', () => ({
  AppUserMenu: () => (
    <button type="button" aria-label="Account menu">
      AD
    </button>
  ),
}))
// @server:auth-end

const NAV = [{ href: '/', label: 'Home' }]

describe('AppHeader', () => {
  it('is the banner, with the display name as the home link first', () => {
    render(<AppHeader nav={NAV} />)

    const banner = screen.getByRole('banner')
    const links = within(banner).getAllByRole('link')
    expect(links[0]).toHaveAttribute('href', '/')
    expect(links[0]).toHaveTextContent('__PROJECT_DISPLAY_NAME__')
  })

  it('holds the Main navigation with the nav table', () => { // @nosidenav
    render(<AppHeader nav={NAV} />) // @nosidenav
    const nav = within(screen.getByRole('banner')).getByRole('navigation', { name: 'Main' }) // @nosidenav
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/') // @nosidenav
  }) // @nosidenav

  it('holds no navigation landmark beside a side nav', () => { // @sidenav
    render(<AppHeader nav={NAV} />) // @sidenav
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument() // @sidenav
  }) // @sidenav

  it('holds the controls: the user menu with auth, the theme menu without', () => {
    render(<AppHeader nav={NAV} />)

    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('button', { name: 'Account menu' })).toBeInTheDocument() // @server:auth
    expect(within(banner).queryByRole('button', { name: 'Theme' })).not.toBeInTheDocument() // @server:auth
    expect(within(banner).getByRole('button', { name: 'Theme' })).toBeInTheDocument() // @noserver:auth
    expect(within(banner).queryByRole('button', { name: /^Account menu/ })).not.toBeInTheDocument() // @noserver:auth
    expect(within(banner).getByRole('button', { name: 'Open navigation' })).toBeInTheDocument()
  })
})
