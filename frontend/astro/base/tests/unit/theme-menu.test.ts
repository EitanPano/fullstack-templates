// @vitest-environment jsdom
// components/ui/theme-menu/theme-menu.ts: the theme control's menu-button behaviour, in a DOM.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { initThemeMenu } from '../../src/components/ui/theme-menu/theme-menu'
import { DEFAULT_THEME } from '../../src/models/theme/constant'

const MARKUP = `
  <div data-theme-menu>
    <button data-theme-menu-button aria-label="Theme" aria-haspopup="menu" aria-expanded="false"></button>
    <div role="menu" aria-label="Theme" hidden data-theme-menu-list>
      <button role="menuitemradio" aria-checked="false" tabindex="-1" data-theme-choice="light">Light</button>
      <button role="menuitemradio" aria-checked="false" tabindex="-1" data-theme-choice="dark">Dark</button>
      <button role="menuitemradio" aria-checked="false" tabindex="-1" data-theme-choice="system">System</button>
    </div>
  </div>
  <p data-outside>Elsewhere</p>`

function mount() {
  document.body.innerHTML = MARKUP
  vi.stubGlobal(
    'matchMedia',
    () => ({ matches: false, addEventListener: () => undefined }) as unknown as MediaQueryList,
  )
  const menu = initThemeMenu()[0] as HTMLElement
  const button = menu.querySelector<HTMLElement>('[data-theme-menu-button]') as HTMLElement
  const list = menu.querySelector<HTMLElement>('[role="menu"]') as HTMLElement
  const item = (name: string) =>
    [...menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find(
      (element) => element.textContent === name,
    ) as HTMLElement
  return { menu, button, list, item }
}

const key = (target: HTMLElement, name: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
})

describe('initThemeMenu', () => {
  // Chrome throws a SecurityError on the `localStorage` getter itself when site data is blocked.
  it('still wires the menu when storage is blocked, and applies a choice', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
    try {
      const { menu, button, list, item } = mount()
      // Nothing is readable, so the brand's default theme applies.
      expect(menu.dataset.choice).toBe(DEFAULT_THEME)
      button.click()
      expect(list.hidden).toBe(false)
      item('Dark').click()
      expect(document.documentElement.dataset.theme).toBe('dark')
    } finally {
      if (descriptor) Object.defineProperty(window, 'localStorage', descriptor)
    }
  })

  it('checks the stored choice and keeps the menu closed', () => {
    localStorage.setItem('theme', 'dark')
    const { menu, list, item } = mount()

    expect(menu.dataset.choice).toBe('dark')
    expect(item('Dark').getAttribute('aria-checked')).toBe('true')
    expect(item('Light').getAttribute('aria-checked')).toBe('false')
    expect(list.hidden).toBe(true)
  })

  it('opens on a click with focus on the checked item, and closes on a second click', () => {
    localStorage.setItem('theme', 'system')
    const { button, list, item } = mount()

    button.click()
    expect(list.hidden).toBe(false)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(item('System'))

    button.click()
    expect(list.hidden).toBe(true)
    expect(button.getAttribute('aria-expanded')).toBe('false')
  })

  it('stores, applies and checks a chosen item, then closes and returns focus', () => {
    localStorage.setItem('theme', 'light')
    const { menu, button, list, item } = mount()

    button.click()
    item('Dark').click()

    expect(localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(menu.dataset.choice).toBe('dark')
    expect(item('Dark').getAttribute('aria-checked')).toBe('true')
    expect(item('Light').getAttribute('aria-checked')).toBe('false')
    expect(list.hidden).toBe(true)
    expect(document.activeElement).toBe(button)
  })

  it('moves with the arrow keys, Home and End, and wraps', () => {
    localStorage.setItem('theme', 'light')
    const { button, item } = mount()

    key(button, 'ArrowDown')
    expect(document.activeElement).toBe(item('Light'))
    key(item('Light'), 'ArrowDown')
    expect(document.activeElement).toBe(item('Dark'))
    key(item('Dark'), 'End')
    expect(document.activeElement).toBe(item('System'))
    key(item('System'), 'ArrowDown')
    expect(document.activeElement).toBe(item('Light'))
    key(item('Light'), 'ArrowUp')
    expect(document.activeElement).toBe(item('System'))
    key(item('System'), 'Home')
    expect(document.activeElement).toBe(item('Light'))
  })

  it('closes on Escape with focus back on the button, and on a click outside', () => {
    const { button, list, item } = mount()

    button.click()
    key(item('Light'), 'Escape')
    expect(list.hidden).toBe(true)
    expect(document.activeElement).toBe(button)

    button.click()
    document.querySelector<HTMLElement>('[data-outside]')?.click()
    expect(list.hidden).toBe(true)
    expect(localStorage.getItem('theme')).toBeNull()
  })
})
