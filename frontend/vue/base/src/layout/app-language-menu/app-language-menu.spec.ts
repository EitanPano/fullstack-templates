import userEvent from '@testing-library/user-event'
import { screen, within } from '@testing-library/vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import { i18n } from '@/core/i18n/i18n'
import DropdownMenu from '@/shared/components/dropdown-menu/dropdown-menu.vue'
import { useLanguageStore } from '@/store/language.store'
import { renderWithApp } from '@/testing/render'

import AppLanguageMenu from './app-language-menu.vue'

const root = document.documentElement

// The items form inside another menu, as the user menu renders it.
const InMenu = defineComponent({
  setup: () => () =>
    h(DropdownMenu, { label: 'Host' }, { default: () => h(AppLanguageMenu, { items: true }) }),
})

describe('AppLanguageMenu', () => {
  afterEach(() => {
    localStorage.clear()
    i18n.global.locale.value = 'en'
    root.setAttribute('lang', 'en')
    root.setAttribute('dir', 'ltr')
    vi.restoreAllMocks()
  })

  it('standalone: a Language button opening each language named in itself, the current checked', async () => {
    await renderWithApp(AppLanguageMenu, { i18n })

    await userEvent.click(screen.getByRole('button', { name: 'Language' }))

    const group = await screen.findByRole('group', { name: 'Language' })
    const english = within(group).getByRole('menuitemradio', { name: 'English' })
    const hebrew = within(group).getByRole('menuitemradio', { name: 'עברית' })
    expect(english).toHaveAttribute('aria-checked', 'true')
    expect(hebrew).toHaveAttribute('aria-checked', 'false')
    expect(within(hebrew).getByText('עברית')).toHaveAttribute('lang', 'he')
  })

  it('switches the language and the direction from the menu', async () => {
    await renderWithApp(AppLanguageMenu, { i18n })
    const store = useLanguageStore()
    await userEvent.click(screen.getByRole('button', { name: 'Language' }))

    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'עברית' }))

    await vi.waitFor(() => {
      expect(store.code).toBe('he')
    })
    expect(root.getAttribute('dir')).toBe('rtl')
    expect(await screen.findByRole('button', { name: 'שפה' })).toBeInTheDocument()
  })

  it('stays on the current language when the table cannot be loaded', async () => {
    await renderWithApp(AppLanguageMenu, { i18n })
    const store = useLanguageStore()
    vi.spyOn(store, 'setLang').mockResolvedValue(false)
    await userEvent.click(screen.getByRole('button', { name: 'Language' }))

    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'עברית' }))

    expect(store.code).toBe('en')
    expect(root.getAttribute('dir')).toBe('ltr')
  })

  it('puts a class passed to it on its trigger, with no Vue warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await renderWithApp(AppLanguageMenu, { i18n, props: { class: 'from-product' } })

    expect(screen.getByRole('button', { name: 'Language' })).toHaveClass(
      'language-menu',
      'from-product',
    )
    expect(warn).not.toHaveBeenCalled()
  })

  it('as items: the same named group inside another menu, with no trigger of its own', async () => {
    await renderWithApp(InMenu, { i18n })

    await userEvent.click(screen.getByRole('button', { name: 'Host' }))

    const group = await screen.findByRole('group', { name: 'Language' })
    expect(within(group).getAllByRole('menuitemradio')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Language' })).toBeNull()
  })
})
