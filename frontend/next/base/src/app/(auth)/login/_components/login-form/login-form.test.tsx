import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LoginForm } from './login-form'

// The action and the toast library are boundaries: the action is a fake that answers like
// next-safe-action does, so the test asserts what the person sees.
vi.mock('@/actions/auth/auth', () => ({ login: vi.fn(), signup: vi.fn() }))
vi.mock('@/shared/components/toaster/toaster', () => ({ toastError: vi.fn() }))

const { login } = await import('@/actions/auth/auth')
const { toastError } = await import('@/shared/components/toaster/toaster')

async function fill(email: string, password: string) {
  if (email) await userEvent.type(screen.getByLabelText('Email'), email)
  if (password) await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Login' }))
}

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits the credentials and the page to come back to', async () => {
    vi.mocked(login).mockResolvedValue({})
    render(<LoginForm next="/profile" />)

    await fill('a@b.co', 'correct horse')

    expect(login).toHaveBeenCalledTimes(1)
    expect(vi.mocked(login).mock.calls[0]?.[0]).toEqual({
      email: 'a@b.co',
      password: 'correct horse',
      next: '/profile',
    })
    expect(toastError).not.toHaveBeenCalled()
  })

  it('clears the fields after success, so no typed password stays in a kept page', async () => {
    vi.mocked(login).mockResolvedValue({})
    render(<LoginForm />)

    await fill('a@b.co', 'correct horse')

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue(''))
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('clears the fields when the action ends in a redirect, as a real login does', async () => {
    vi.mocked(login).mockRejectedValue(
      Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;push;/;307;' }),
    )
    render(<LoginForm />)

    await fill('a@b.co', 'correct horse')

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue(''))
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('labels the button while the action is pending', async () => {
    vi.mocked(login).mockReturnValue(new Promise(() => undefined))
    render(<LoginForm />)

    await fill('a@b.co', 'correct horse')

    expect(await screen.findByRole('button', { name: 'Logging in…' })).toBeDisabled()
  })

  it('shows field errors on their fields and does not call the action', async () => {
    render(<LoginForm />)

    await fill('not-an-email', 'short')

    expect(login).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter a valid email address')).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument()
    expect(toastError).not.toHaveBeenCalled()
  })

  it('reports a refused login (wrong password) with a toast, leaving the fields unmarked', async () => {
    vi.mocked(login).mockResolvedValue({ serverError: 'Email or password is wrong.' })
    render(<LoginForm />)

    await fill('a@b.co', 'correct horse')

    expect(toastError).toHaveBeenCalledWith('Email or password is wrong.')
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Password')).not.toHaveAttribute('aria-invalid')
  })

  it('puts an error the server returned for a field on that field, and not in a toast', async () => {
    vi.mocked(login).mockResolvedValue({
      validationErrors: { email: { _errors: ['Check this field.'] } },
    })
    render(<LoginForm />)

    await fill('a@b.co', 'correct horse')

    expect(await screen.findByText('Check this field.')).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(toastError).not.toHaveBeenCalled()
  })

  it('toasts the message of an error for a field the form does not have', async () => {
    vi.mocked(login).mockResolvedValue({
      validationErrors: { nickname: { _errors: ['Pick another nickname.'] } } as never,
    })
    render(<LoginForm />)

    await fill('a@b.co', 'correct horse')

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith('Pick another nickname.')
    })
  })

  it('links to signup', () => {
    render(<LoginForm />)

    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/signup',
    )
  })
})
