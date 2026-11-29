import { screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { useNotificationStore } from '@/store/notification.store'
import { renderWithApp } from '@/testing/render'
import { Page } from '@/testing/stubs'

import AppMainLayout from './app-main-layout.vue'
import { PARTS } from './parts'

// Plain content: a page that renders its own <header> could be reported as a banner by the
// testing library, even inside main, and that is not what these tests are about.
const routes = [{ path: '/', component: Page }]
const props = { nav: [{ path: '/', labelKey: 'nav.home' }] }

async function open(initialState?: Record<string, unknown>) {
  return renderWithApp(AppMainLayout, { routes, props, initialState })
}

describe('MainLayout', () => {
  it('has the skip link first in the tab order, then the banner, then the one main', async () => {
    await open()

    await userEvent.tab()

    const skip = screen.getByRole('link', { name: 'Skip to content' })
    expect(skip).toHaveFocus()
    const banner = screen.getByRole('banner')
    const main = screen.getByRole('main')
    expect(skip.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  it('has one main navigation: in the banner, or beside main for a side-nav type', async () => {
    await open()

    const navs = screen.getAllByRole('navigation', { name: 'Main' })
    expect(navs).toHaveLength(1)
    const nav = navs[0] as HTMLElement
    expect(screen.getByRole('banner').contains(nav)).toBe(PARTS.sideNav === undefined)
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    if (PARTS.sideNav) {
      expect(
        nav.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    }
  })

  it('renders the routed page inside main, which is the skip link target', async () => {
    await open()

    const main = screen.getByRole('main')

    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
    expect(within(main).getByRole('heading', { name: 'The page' })).toBeInTheDocument()
  })

  it('moves focus to main when the skip link is followed, without leaving the route', async () => {
    const { router } = await open()

    await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }))

    expect(screen.getByRole('main')).toHaveFocus()
    expect(router.currentRoute.value.hash).toBe('')
  })

  it('renders the toasts the notification store holds', async () => {
    await open()

    useNotificationStore().showError('errors.unexpected')

    expect(
      (await screen.findAllByText('Something went wrong. Please try again.')).length,
    ).toBeGreaterThan(0)
  })

  it('applies the saved theme, because the layout owns the theme store', async () => {
    document.documentElement.removeAttribute('data-theme')

    await open({ theme: { choice: 'dark' } })

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })
})
