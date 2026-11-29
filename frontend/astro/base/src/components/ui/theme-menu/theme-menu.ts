// theme-menu.ts belongs: the behaviour of theme-menu.astro, the menu-button pattern: the button
// opens the menu (click, arrow keys), the arrows move between items, Escape closes, a choice is
// stored, applied and checked. The choice and its storage are services/theme.ts.
// It does not belong: the markup (theme-menu.astro) or the logic (services/theme.ts).
import type { ThemeChoice } from '../../../models/theme/type'
import { applyTheme, pageStorage, readTheme, toTheme, writeTheme } from '../../../services/theme'

// Wires every `[data-theme-menu]` under `root`; returns the menus it wired.
export function initThemeMenu(root: ParentNode = document): HTMLElement[] {
  const menus = [...root.querySelectorAll<HTMLElement>('[data-theme-menu]')]
  const dark = matchMedia('(prefers-color-scheme: dark)')
  for (const menu of menus) wire(menu, dark)
  // A system choice follows the OS while the page is open.
  dark.addEventListener('change', () => {
    if (readTheme(pageStorage()) === 'system') {
      applyTheme(document.documentElement, 'system', dark.matches)
    }
  })
  return menus
}

function wire(menu: HTMLElement, dark: MediaQueryList) {
  const button = menu.querySelector<HTMLElement>('[data-theme-menu-button]')
  const list = menu.querySelector<HTMLElement>('[data-theme-menu-list]')
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
  if (!button || !list || items.length === 0) return

  const render = (choice: ThemeChoice) => {
    menu.dataset.choice = choice
    for (const item of items) {
      item.setAttribute('aria-checked', String(item.dataset.themeChoice === choice))
    }
  }
  const focusAt = (index: number) => items[(index + items.length) % items.length]?.focus()
  const open = (index: number) => {
    list.hidden = false
    button.setAttribute('aria-expanded', 'true')
    focusAt(index)
  }
  const close = (refocus: boolean) => {
    if (list.hidden) return
    list.hidden = true
    button.setAttribute('aria-expanded', 'false')
    if (refocus) button.focus()
  }
  const checked = () =>
    Math.max(
      0,
      items.findIndex((item) => item.getAttribute('aria-checked') === 'true'),
    )

  render(readTheme(pageStorage()))
  button.addEventListener('click', () => {
    if (list.hidden) open(checked())
    else close(false)
  })
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    open(event.key === 'ArrowUp' ? items.length - 1 : checked())
  })

  items.forEach((item, index) => {
    item.addEventListener('click', () => {
      const choice = toTheme(item.dataset.themeChoice) ?? 'system'
      writeTheme(pageStorage(), choice)
      applyTheme(document.documentElement, choice, dark.matches)
      render(choice)
      close(true)
    })
    item.addEventListener('keydown', (event) => {
      const moves: Record<string, number> = {
        ArrowDown: index + 1,
        ArrowUp: index - 1,
        Home: 0,
        End: items.length - 1,
      }
      const target = moves[event.key]
      if (target !== undefined) {
        event.preventDefault()
        focusAt(target)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        close(true)
      } else if (event.key === 'Tab') {
        close(false)
      }
    })
  })
  // A click anywhere else closes the menu.
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target as Node)) close(false)
  })
}
