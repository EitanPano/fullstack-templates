import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppUserMenu } from '@/layout/app-user-menu/app-user-menu'
import { AppUserMenuDropdown } from '@/layout/app-user-menu/app-user-menu-dropdown'

// The session read, the logout action and the theme hook are boundaries.
const readSession = vi.fn()
vi.mock('@/core/auth/session', () => ({
  // The account of the faked session, as getCurrentUser reads it.
  getCurrentUser: async () => ((await readSession()) as { user: unknown } | null)?.user ?? null,
}))
vi.mock('@/actions/auth/auth', () => ({ login: vi.fn(), signup: vi.fn(), logout: vi.fn() }))
const setTheme = vi.fn()
let theme: string | undefined = 'light'
vi.mock('@/shared/components/theme/theme', () => ({ useAppTheme: () => ({ theme, setTheme }) }))

const { logout } = await import('@/actions/auth/auth')

const user = { id: 'u1', email: 'ada.lovelace@example.com', role: 'user' }
const account = { email: 'ada@example.com', initials: 'AD' }

async function open() {
  await userEvent.click(screen.getByRole('button', { name: /^Account menu/ }))
}

// The menu's items in order, links, actions and radio items alike.
function itemTexts(): (string | null)[] {
  return [...screen.getByRole('menu').querySelectorAll('[role^="menuitem"]')].map(
    (item) => item.textContent,
  )
}

describe('AppUserMenu (the session read)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    theme = 'light'
  })

  it('shows the signed-in account: initials on the trigger, the email inside the menu', async () => {
    readSession.mockResolvedValue({ user, accessToken: 't' })
    render(await AppUserMenu())

    expect(screen.getByRole('button', { name: 'Account menu, AD' })).toHaveTextContent('AD')
    // The email is never header text.
    expect(screen.queryByText('ada.lovelace@example.com')).not.toBeInTheDocument()
    await open()

    expect(screen.getByText('ada.lovelace@example.com')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Logout' })).toBeInTheDocument()
  })

  it('is the signed-out menu when nobody is signed in', async () => {
    readSession.mockResolvedValue(null)
    render(await AppUserMenu())

    expect(screen.getByRole('button', { name: /^Account menu/ })).toHaveAccessibleName(
      'Account menu',
    )
    await open()

    expect(screen.getByRole('menuitem', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('menuitem', { name: 'Logout' })).not.toBeInTheDocument()
  })
})

describe('AppUserMenuDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    theme = 'light'
  })

  it('lists Login, Signup, then the theme group when signed out', async () => {
    render(<AppUserMenuDropdown account={null} />)
    await open()

    expect(itemTexts()).toEqual(['Login', 'Signup', 'Light', 'Dark', 'System'])
    expect(screen.getByRole('menuitem', { name: 'Signup' })).toHaveAttribute('href', '/signup')
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument()
  })

  it('lists the email, the theme group, then Logout when signed in, without Settings', async () => {
    render(<AppUserMenuDropdown account={account} />)
    await open()

    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    expect(itemTexts()).toEqual(['Light', 'Dark', 'System', 'Logout'])
    expect(screen.queryByRole('menuitem', { name: 'Settings' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Login' })).not.toBeInTheDocument()
  })

  it('lists Settings before the theme group only when it is given a route', async () => {
    render(<AppUserMenuDropdown account={account} settingsHref="/settings" />)
    await open()

    expect(itemTexts()).toEqual(['Settings', 'Light', 'Dark', 'System', 'Logout'])
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveAttribute('href', '/settings')
  })

  it('runs the logout action from the Logout item', async () => {
    vi.mocked(logout).mockResolvedValue({})
    render(<AppUserMenuDropdown account={account} />)
    await open()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Logout' }))

    expect(logout).toHaveBeenCalledTimes(1)
  })

  it('logs nobody out until Logout is chosen', async () => {
    render(<AppUserMenuDropdown account={account} />)
    await open()

    expect(logout).not.toHaveBeenCalled()
  })

  it('switches the theme from the menu', async () => {
    render(<AppUserMenuDropdown account={null} />)
    await open()

    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }))

    expect(setTheme).toHaveBeenCalledWith('dark')
  })

  it('puts the initials it shows into the button name (WCAG 2.5.3, axe label-content-name-mismatch)', () => {
    // aria-hidden does not satisfy the rule: the name itself must contain the visible text.
    render(<AppUserMenuDropdown account={account} />)

    expect(screen.getByText('AD')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Account menu, AD' })).toBeInTheDocument()
  })
})
