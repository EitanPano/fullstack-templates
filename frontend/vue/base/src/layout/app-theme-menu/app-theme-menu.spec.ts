import { screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import DropdownMenu from '@/shared/components/dropdown-menu/dropdown-menu.vue'
import { useThemeStore } from '@/store/theme.store'
import { renderWithApp } from '@/testing/render'

import AppThemeMenu from './app-theme-menu.vue'

// The items form inside another menu, as the user menu renders it.
const InMenu = defineComponent({
  setup: () => () =>
    h(DropdownMenu, { label: 'Host' }, { default: () => h(AppThemeMenu, { items: true }) }),
})

describe('AppThemeMenu', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('standalone: a Theme button opening Light, Dark and System, the current one checked', async () => {
    await renderWithApp(AppThemeMenu)
    useThemeStore().set('light')

    await userEvent.click(screen.getByRole('button', { name: 'Theme' }))

    const group = await screen.findByRole('group', { name: 'Theme' })
    const items = within(group).getAllByRole('menuitemradio')
    expect(items.map((item) => item.textContent.trim())).toEqual(['Light', 'Dark', 'System'])
    expect(within(group).getByRole('menuitemradio', { name: 'Light' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('sets the theme chosen and closes', async () => {
    await renderWithApp(AppThemeMenu)
    const store = useThemeStore()
    store.set('light')
    await userEvent.click(screen.getByRole('button', { name: 'Theme' }))

    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'System' }))

    expect(store.choice).toBe('system')
    await vi.waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull()
    })
  })

  it('puts a class passed to it on its trigger, with no Vue warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await renderWithApp(AppThemeMenu, { props: { class: 'from-product' } })

    expect(screen.getByRole('button', { name: 'Theme' })).toHaveClass('theme-menu', 'from-product')
    expect(warn).not.toHaveBeenCalled()
  })

  it('as items: the same named group inside another menu, with no trigger of its own', async () => {
    await renderWithApp(InMenu)
    const store = useThemeStore()
    store.set('dark')

    await userEvent.click(screen.getByRole('button', { name: 'Host' }))

    const group = await screen.findByRole('group', { name: 'Theme' })
    expect(within(group).getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.queryByRole('button', { name: 'Theme' })).toBeNull()
    await userEvent.click(within(group).getByRole('menuitemradio', { name: 'Light' }))
    expect(store.choice).toBe('light')
  })
})
