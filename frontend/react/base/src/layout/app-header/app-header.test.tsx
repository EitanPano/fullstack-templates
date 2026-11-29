import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AppHeader } from '@/layout/app-header/app-header'
import { createStore } from '@/store'
import { stubApi } from '@/testing/stub-api'

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/post', label: 'Posts' },
]

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}

// With auth the user menu reads the session: the stub answers 404, a visitor.
function setup(route = '/') {
  stubApi({})
  render(
    <Provider store={createStore()}>
      <MemoryRouter initialEntries={[route]}>
        <AppHeader nav={NAV} />
        <Where />
      </MemoryRouter>
    </Provider>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Header', () => {
  it('opens with the brand: a link home', () => {
    setup('/post')

    const links = within(screen.getByRole('banner')).getAllByRole('link')
    expect(links[0]).toHaveAttribute('href', '/')
  })

  // @nosidenav-start
  it('holds the Main navigation (the header types)', () => {
    setup()

    const nav = within(screen.getByRole('banner')).getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link')).toHaveLength(NAV.length)
  })
  // @nosidenav-end
  // @sidenav-start
  it('holds no navigation landmark (the side nav types)', () => {
    setup()

    expect(within(screen.getByRole('banner')).queryByRole('navigation')).not.toBeInTheDocument()
  })
  // @sidenav-end

  // @server:auth-start
  it('ends with the user menu (with auth)', async () => {
    setup()

    const banner = screen.getByRole('banner')
    expect(await within(banner).findByRole('button', { name: 'Account menu' })).toBeVisible()
    expect(within(banner).queryByRole('button', { name: 'Theme' })).not.toBeInTheDocument()
  })
  // @server:auth-end
  // @noserver:auth-start
  it('ends with the standalone Theme control (without auth)', () => {
    setup()

    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('button', { name: 'Theme' })).toBeVisible()
    expect(within(banner).queryByRole('button', { name: /^Account menu/ })).not.toBeInTheDocument()
  })
  // @noserver:auth-end

  it('opens the navigation sheet with every entry and closes it when one is chosen', async () => {
    setup('/post')

    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    const sheet = await screen.findByRole('dialog', { name: 'Navigation' })
    expect(within(sheet).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Home',
      'Posts',
    ])

    await userEvent.click(within(sheet).getByRole('link', { name: 'Home' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/)
  })

  it('closes the navigation sheet with its Close button', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    await screen.findByRole('dialog', { name: 'Navigation' })

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
