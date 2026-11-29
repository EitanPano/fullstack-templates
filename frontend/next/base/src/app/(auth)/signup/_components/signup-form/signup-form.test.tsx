import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SignupForm } from './signup-form'

vi.mock('@/actions/auth/auth', () => ({ login: vi.fn(), signup: vi.fn() }))
vi.mock('@/shared/components/toaster/toaster', () => ({ toastError: vi.fn() }))

const { signup } = await import('@/actions/auth/auth')
const { toastError } = await import('@/shared/components/toaster/toaster')

async function fill(email: string, password: string, confirm: string) {
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.type(screen.getByLabelText('Confirm password'), confirm)
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
}

describe('SignupForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits email, password and confirmation', async () => {
    vi.mocked(signup).mockResolvedValue({})
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    expect(signup).toHaveBeenCalledTimes(1)
    expect(vi.mocked(signup).mock.calls[0]?.[0]).toMatchObject({
      email: 'a@b.co',
      password: 'correct horse',
      confirm: 'correct horse',
    })
  })

  it('clears the fields after success, so no typed password stays in a kept page', async () => {
    vi.mocked(signup).mockResolvedValue({})
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue(''))
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Confirm password')).toHaveValue('')
  })

  it('clears the fields when the action ends in a redirect, as a real signup does', async () => {
    vi.mocked(signup).mockRejectedValue(
      Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;push;/;307;' }),
    )
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue(''))
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Confirm password')).toHaveValue('')
  })

  it('labels the button while the action is pending', async () => {
    vi.mocked(signup).mockReturnValue(new Promise(() => undefined))
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    expect(await screen.findByRole('button', { name: 'Creating account…' })).toBeDisabled()
  })

  it('shows a confirmation that differs on the confirmation field', async () => {
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'something else')

    expect(signup).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Passwords do not match')).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Password')).not.toHaveAttribute('aria-invalid')
  })

  it('shows a taken email (409) on the email field, with no toast repeating it', async () => {
    vi.mocked(signup).mockResolvedValue({
      validationErrors: {
        email: { _errors: ['That email is already registered. Log in instead.'] },
      },
    })
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    expect(
      await screen.findByText('That email is already registered. Log in instead.'),
    ).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(toastError).not.toHaveBeenCalled()
  })

  it('reports the rate limit (429) with a toast', async () => {
    vi.mocked(signup).mockResolvedValue({
      serverError: 'Too many signup attempts. Wait a few minutes and try again.',
    })
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    expect(toastError).toHaveBeenCalledWith(
      'Too many signup attempts. Wait a few minutes and try again.',
    )
  })

  it('toasts the message of an error for a field the form does not have', async () => {
    vi.mocked(signup).mockResolvedValue({
      validationErrors: { nickname: { _errors: ['Pick another nickname.'] } } as never,
    })
    render(<SignupForm />)

    await fill('a@b.co', 'correct horse', 'correct horse')

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith('Pick another nickname.')
    })
  })

  it('links to login', () => {
    render(<SignupForm />)

    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
  })
})
