import { screen } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Component } from 'vue'

import { createAppI18n } from '@/core/i18n/i18n'
import he from '@/core/i18n/translations/he.json'
import HomePage from '@/pages/home/home-page/home-page.vue'
import NotFoundPage from '@/pages/not-found/not-found-page/not-found-page.vue'
import { renderWithApp } from '@/testing/render'

import AppHeader from './app-header/app-header.vue'
import AppLanguageMenu from './app-language-menu/app-language-menu.vue'
import AppMainLayout from './app-main-layout/app-main-layout.vue'
import AppMenu from './app-menu/app-menu.vue'
import AppThemeMenu from './app-theme-menu/app-theme-menu.vue'
import AppToastHost from './app-toast-host/app-toast-host.vue'

const root = document.documentElement
const NAV = [{ path: '/', labelKey: 'nav.home' }]

// Each part with the props it needs.
const PARTS: [string, Component, Record<string, unknown>][] = [
  ['AppThemeMenu', AppThemeMenu, {}],
  ['AppLanguageMenu', AppLanguageMenu, {}],
  ['AppMenu', AppMenu, { nav: NAV }],
  ['AppHeader', AppHeader, { nav: NAV }],
  ['ToastHost', AppToastHost, {}],
  ['MainLayout', AppMainLayout, { nav: NAV }],
  ['HomePage', HomePage, {}],
  ['NotFoundPage', NotFoundPage, {}],
]

function hebrew() {
  const i18n = createAppI18n()
  i18n.global.setLocaleMessage('he', he)
  i18n.global.locale.value = 'he'
  return i18n
}

// Every layout, component and page, mounted the way the app is after the language switched to
// Hebrew: <html dir="rtl">, the Hebrew table installed.
describe('the frame and its parts under dir="rtl"', () => {
  beforeEach(() => {
    root.setAttribute('lang', 'he')
    root.setAttribute('dir', 'rtl')
  })

  afterEach(() => {
    root.setAttribute('lang', 'en')
    root.setAttribute('dir', 'ltr')
    vi.restoreAllMocks()
  })

  it.each(PARTS)(
    'renders %s in Hebrew without a missing key or a Vue warning',
    async (_, component, props) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await renderWithApp(component, { i18n: hebrew(), props })

      expect(root.getAttribute('dir')).toBe('rtl')
      expect(warn).not.toHaveBeenCalled()
    },
  )

  it('puts the layout copy in Hebrew', async () => {
    await renderWithApp(AppMainLayout, { i18n: hebrew(), props: { nav: NAV } })

    expect(screen.getAllByRole('link', { name: he.app.skipToContent }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: he.nav.open }).length).toBeGreaterThan(0)
  })

  it('puts a page in Hebrew', async () => {
    await renderWithApp(NotFoundPage, { i18n: hebrew() })

    expect(screen.getByRole('heading', { level: 1, name: he.notFound.title })).toBeInTheDocument()
  })
})
