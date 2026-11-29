import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppToastHost } from '@/layout/app-toast-host/app-toast-host'

// The theme hook and the toast primitive are boundaries: the test asserts which theme the host
// hands the toaster.
let theme: string | undefined = 'dark'
vi.mock('@/shared/components/theme/theme', () => ({ useAppTheme: () => ({ theme }) }))
vi.mock('@/shared/components/toaster/toaster', () => ({
  Toaster: ({ theme: given }: { theme?: string }) => <p>toaster in {given}</p>,
}))

describe('AppToastHost', () => {
  beforeEach(() => {
    theme = 'dark'
  })

  it('mounts the toaster in the app theme', () => {
    render(<AppToastHost />)

    expect(screen.getByText('toaster in dark')).toBeInTheDocument()
  })

  it('uses the system theme until the theme is known', () => {
    theme = undefined
    render(<AppToastHost />)

    expect(screen.getByText('toaster in system')).toBeInTheDocument()
  })
})
