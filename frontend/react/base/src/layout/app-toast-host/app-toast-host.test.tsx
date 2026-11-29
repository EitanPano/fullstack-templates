import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { describe, expect, it, vi } from 'vitest'

import { AppToastHost } from '@/layout/app-toast-host/app-toast-host'
import { createStore } from '@/store'
import { themeRestored } from '@/store/theme.slice'

// The toast library is a boundary: the mock shows the theme the host passes.
vi.mock('@/shared/components/toaster/toaster', () => ({
  Toaster: ({ theme }: { theme: string }) => <p data-testid="toaster">{theme}</p>,
}))

function setup(theme: 'light' | 'dark' | 'system') {
  const store = createStore()
  store.dispatch(themeRestored(theme))
  render(
    <Provider store={store}>
      <AppToastHost />
    </Provider>,
  )
}

describe('ToastHost', () => {
  it('mounts the toaster with the theme choice from the store', () => {
    setup('dark')

    expect(screen.getByTestId('toaster')).toHaveTextContent('dark')
  })

  it('passes system through, for the toaster to follow the OS', () => {
    setup('system')

    expect(screen.getByTestId('toaster')).toHaveTextContent('system')
  })
})
