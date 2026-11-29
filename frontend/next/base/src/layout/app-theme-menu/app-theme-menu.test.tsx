import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown-menu/dropdown-menu'
import { AppThemeMenu } from '@/layout/app-theme-menu/app-theme-menu'

// The theme hook is a boundary: its hook is faked so the test asserts which theme is requested.
const setTheme = vi.fn()
let theme: string | undefined = 'dark'
vi.mock('@/shared/components/theme/theme', () => ({ useAppTheme: () => ({ theme, setTheme }) }))

// As items, the group needs an open menu around it.
async function openItems() {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Other menu</DropdownMenuTrigger>
      <DropdownMenuContent>
        <AppThemeMenu items />
      </DropdownMenuContent>
    </DropdownMenu>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Other menu' }))
}

describe('AppThemeMenu', () => {
  beforeEach(() => {
    setTheme.mockClear()
    theme = 'dark'
  })

  it('stands alone as a Theme button whose menu offers the three choices', async () => {
    render(<AppThemeMenu />)

    await userEvent.click(screen.getByRole('button', { name: 'Theme' }))

    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked()
  })

  it('offers Light, Dark and System as items and marks the active one', async () => {
    await openItems()

    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: 'Light' })).not.toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: 'System' })).not.toBeChecked()
  })

  it('renders no Theme button of its own as items', async () => {
    await openItems()

    expect(screen.queryByRole('button', { name: 'Theme' })).not.toBeInTheDocument()
  })

  it('requests the chosen theme', async () => {
    await openItems()

    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Light' }))

    expect(setTheme).toHaveBeenCalledWith('light')
  })

  it('reads a theme that is not resolved yet as System', async () => {
    theme = undefined
    await openItems()

    expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeChecked()
  })
})
