import { screen, within } from '@testing-library/vue'
import { describe, expect, it } from 'vitest'

import { renderWithApp } from '@/testing/render'
import { Page } from '@/testing/stubs'

import AppSideNav from './app-side-nav.vue'

const routes = [{ path: '/', component: Page }]
const NAV = [{ path: '/', labelKey: 'nav.home' }]

describe('AppSideNav', () => {
  it('is the navigation named Main, holding the menu of the nav table', async () => {
    await renderWithApp(AppSideNav, { routes, props: { nav: NAV } })

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toHaveClass('side-nav')
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('renders an empty menu for an empty table', async () => {
    await renderWithApp(AppSideNav, { routes, props: { nav: [] } })

    expect(within(screen.getByRole('navigation')).queryByRole('link')).toBeNull()
  })
})
