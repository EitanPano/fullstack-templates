import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import MainError from '@/app/(main)/error'
import MainLoading from '@/app/(main)/loading'

describe('the (main) route group states', () => {
  it('error.tsx is a user-safe message with a retry that calls reset', async () => {
    const reset = vi.fn()
    render(<MainError error={new Error('secret stack detail')} reset={reset} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.queryByText(/secret stack detail/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('loading.tsx announces a busy region', () => {
    render(<MainLoading />)

    expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true')
  })
})
