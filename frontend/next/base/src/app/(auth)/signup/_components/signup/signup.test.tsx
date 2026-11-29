import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Signup } from './signup'

vi.mock('@/actions/auth/auth', () => ({
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
}))

describe('the signup screen', () => {
  it('renders its card', async () => {
    render(await Signup({ searchParams: Promise.resolve({}) }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Create your account' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument()
  })
})
