import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Login } from './login'

vi.mock('@/actions/auth/auth', () => ({
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
}))

describe('the login screen', () => {
  it('renders its card with the form', async () => {
    render(await Login({ searchParams: Promise.resolve({}) }))

    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('hands the form only a path on this site as the page to return to', async () => {
    render(await Login({ searchParams: Promise.resolve({ next: 'https://evil.example' }) }))

    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/signup',
    )
  })
})
