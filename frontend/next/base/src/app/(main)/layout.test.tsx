import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import MainLayout from '@/app/(main)/layout'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))
// The user menu reads the session (an async Server Component); its own test covers it.
// @server:auth-start
vi.mock('@/layout/app-user-menu/app-user-menu', () => ({
  AppUserMenu: () => <p>user menu</p>,
}))
// @server:auth-end

function renderFrame() {
  render(
    <MainLayout>
      <p>content</p>
    </MainLayout>,
  )
}

// The frame AppMainLayout renders for the group: skip link, banner, (side nav), the one main.
describe('the main layout', () => {
  it('renders the skip link first, then the banner, then the one main with the page', () => {
    renderFrame()

    const skip = screen.getByRole('link', { name: 'Skip to content' })
    const banner = screen.getByRole('banner')
    const main = screen.getByRole('main')
    expect(skip).toHaveAttribute('href', '#main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
    expect(screen.getAllByRole('link')[0]).toBe(skip)
    expect(skip.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(main).toContainElement(screen.getByText('content'))
  })

  it('has exactly one main, a banner holding a link home, and no contentinfo', () => {
    renderFrame()

    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(within(screen.getByRole('banner')).getAllByRole('link')[0]).toHaveAttribute('href', '/')
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })

  it('puts the Main navigation where the type wants it', () => {
    renderFrame()

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(screen.getByRole('banner')).toContainElement(nav) // @nosidenav
    expect(screen.getByRole('banner')).not.toContainElement(nav) // @sidenav
    expect(nav.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy() // @sidenav
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })
})
