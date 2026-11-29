import { screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'

import type { NavEntry } from '@/models/nav/interface'
import { ROLES_KEY } from '@/shared/directives/roles'
import { renderWithApp } from '@/testing/render'
import { Page } from '@/testing/stubs'

import AppMenu from './app-menu.vue'

const routes = [
  { path: '/', component: Page },
  { path: '/profile', component: Page },
  { path: '/admin', component: Page },
]

// Label keys from the copy table, so the names read as a user sees them.
const NAV: readonly NavEntry[] = [
  { path: '/', labelKey: 'nav.home' },
  { path: '/profile', labelKey: 'theme.light' },
  { path: '/admin', labelKey: 'theme.dark', roles: ['admin'] },
]

describe('AppMenu', () => {
  it('renders a link per entry a visitor may see, in order', async () => {
    await renderWithApp(AppMenu, { routes, props: { nav: NAV } })

    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/profile'])
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument()
  })

  it('shows an entry with roles to an account holding one of them', async () => {
    await renderWithApp(AppMenu, {
      routes,
      props: { nav: NAV },
      provide: { [ROLES_KEY as symbol]: ref(['admin']) },
    })

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/profile',
      '/admin',
    ])
  })

  it('marks the current entry, and only it', async () => {
    await renderWithApp(AppMenu, { routes, route: '/profile', props: { nav: NAV } })

    expect(screen.getByRole('link', { name: 'Light' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('emits navigate when an entry is chosen', async () => {
    const view = await renderWithApp(AppMenu, { routes, props: { nav: NAV } })

    await userEvent.click(screen.getByRole('link', { name: 'Light' }))

    expect(view.emitted('navigate')).toHaveLength(1)
    await expect.poll(() => view.router.currentRoute.value.path).toBe('/profile')
  })

  it('renders an empty list for an empty table', async () => {
    await renderWithApp(AppMenu, { routes, props: { nav: [] } })

    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})
