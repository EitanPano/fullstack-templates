import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import Profile, { metadata } from '@/app/(main)/profile/page'

// `ProfileCard` is async and guarded; its own test covers it. Rendering it here would print React's
// "async Client Component" warning (jsdom has no server components), and the page only places it.
vi.mock('./_components/profile-card/profile-card', () => ({
  ProfileCard: () => <p>the profile card</p>,
}))
vi.mock('@/actions/auth/auth', () => ({
  logout: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
}))

const { logout } = await import('@/actions/auth/auth')

describe('the profile page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('has a title and its one h1, and places the card', () => {
    render(<Profile />)

    expect(metadata.title).toBe('Profile')
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByText('the profile card')).toBeInTheDocument()
  })

  it('runs the logout action from its Logout button', async () => {
    vi.mocked(logout).mockResolvedValue({})
    render(<Profile />)

    await userEvent.click(screen.getByRole('button', { name: 'Logout' }))

    expect(logout).toHaveBeenCalledTimes(1)
  })

  it('signs nobody out until the button is pressed', () => {
    render(<Profile />)

    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    expect(logout).not.toHaveBeenCalled()
  })
})
