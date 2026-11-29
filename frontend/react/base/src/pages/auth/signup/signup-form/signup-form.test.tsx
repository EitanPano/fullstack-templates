import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearSessionHint, hasSessionHint } from '@/core/auth/session-hint'
import { SignupForm } from '@/pages/auth/signup/signup-form/signup-form'
import { SESSION, envelope } from '@/testing/auth-fixtures'
import { renderInRouter } from '@/testing/render-in-router'
import { stubApi } from '@/testing/stub-api'

vi.mock('@/shared/components/toaster/toaster', () => ({ showErrorToast: vi.fn() }))
const { showErrorToast } = await import('@/shared/components/toaster/toaster')

async function fill(email: string, password: string, confirm = password) {
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Password', { exact: true }), password)
  await userEvent.type(screen.getByLabelText('Confirm password'), confirm)
  await userEvent.click(screen.getByRole('button', { name: 'Signup' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  clearSessionHint()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe('SignupForm', () => {
  it('signs up without the confirmation field, remembers the browser and goes home', async () => {
    const fetchMock = stubApi({
      'POST /api/auth/signup': Response.json(SESSION, { status: 201 }),
    })
    renderInRouter(<SignupForm />, { route: '/signup' })

    await fill('a@b.co', 'correct horse')

    await waitFor(() => {
      expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/)
    })
    expect(await (fetchMock.mock.calls[0]?.[0] as Request).json()).toEqual({
      email: 'a@b.co',
      password: 'correct horse',
    })
    expect(hasSessionHint()).toBe(true)
  })

  it('goes to the safe next page after signing up', async () => {
    stubApi({ 'POST /api/auth/signup': Response.json(SESSION, { status: 201 }) })
    renderInRouter(<SignupForm next="/profile" />, { route: '/signup' })

    await fill('a@b.co', 'correct horse')

    await waitFor(() => {
      expect(screen.getByTestId('where')).toHaveTextContent('/profile')
    })
  })

  it('shows a taken email on the email field and not as a toast', async () => {
    stubApi({ 'POST /api/auth/signup': () => envelope('conflict', 409) })
    renderInRouter(<SignupForm />, { route: '/signup' })

    await fill('a@b.co', 'correct horse')

    const message = await screen.findByText('That email is already registered. Use Login instead.')
    expect(message).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(showErrorToast).not.toHaveBeenCalled()
    expect(hasSessionHint()).toBe(false)
  })

  it('reports the rate limit in a toast', async () => {
    stubApi({ 'POST /api/auth/signup': () => envelope('rate_limited', 429) })
    renderInRouter(<SignupForm />, { route: '/signup' })

    await fill('a@b.co', 'correct horse')

    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalledWith(
        'Too many signup attempts. Wait a few minutes and try again.',
        undefined,
      )
    })
  })

  it('refuses a confirmation that differs, on the confirmation field', async () => {
    const fetchMock = stubApi({})
    renderInRouter(<SignupForm />, { route: '/signup' })

    await fill('a@b.co', 'correct horse', 'another horse')

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('labels the button while the request is pending', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => undefined))
    renderInRouter(<SignupForm />, { route: '/signup' })

    await fill('a@b.co', 'correct horse')

    expect(await screen.findByRole('button', { name: 'Creating account…' })).toBeDisabled()
  })

  it('links to login', () => {
    renderInRouter(<SignupForm />)

    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
  })
})
