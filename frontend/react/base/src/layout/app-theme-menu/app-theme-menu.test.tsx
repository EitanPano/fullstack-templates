import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { describe, expect, it } from 'vitest'

import { AppThemeMenu } from '@/layout/app-theme-menu/app-theme-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown-menu/dropdown-menu'
import { createStore } from '@/store'
import { selectTheme, themeRestored } from '@/store/theme.slice'

// The items form, inside a menu another control owns (the user menu).
function setup() {
  const store = createStore()
  store.dispatch(themeRestored('light'))
  render(
    <Provider store={store}>
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <AppThemeMenu />
        </DropdownMenuContent>
      </DropdownMenu>
    </Provider>,
  )
  return store
}

// The standalone form: the header's own Theme button.
function setupStandalone() {
  const store = createStore()
  store.dispatch(themeRestored('system'))
  render(
    <Provider store={store}>
      <AppThemeMenu standalone />
    </Provider>,
  )
  return store
}

describe('ThemeMenu', () => {
  it('lists Light, Dark and System in a group labelled Theme, the stored choice checked', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    const group = await screen.findByRole('group', { name: 'Theme' })
    expect(within(group).getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual([
      'Light',
      'Dark',
      'System',
    ])
    expect(screen.getByRole('menuitemradio', { name: 'Light' })).toBeChecked()
  })

  it('dispatches the choice and sets data-theme on the document', async () => {
    const store = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Dark' }))

    expect(selectTheme(store.getState())).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('renders standalone as a button named Theme that opens the same group', async () => {
    setupStandalone()

    await userEvent.click(screen.getByRole('button', { name: 'Theme' }))

    expect(await screen.findByRole('group', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeChecked()
  })

  it('changes the theme from the standalone menu', async () => {
    const store = setupStandalone()
    await userEvent.click(screen.getByRole('button', { name: 'Theme' }))

    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Light' }))

    expect(selectTheme(store.getState())).toBe('light')
  })
})
