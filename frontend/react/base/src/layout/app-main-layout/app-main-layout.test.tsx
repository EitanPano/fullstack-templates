import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AppMainLayout } from '@/layout/app-main-layout/app-main-layout'
import { createStore } from '@/store'
import { stubApi } from '@/testing/stub-api'

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/post', label: 'Posts' },
]

// Plain content: a page header renders a <header>, which the testing library can report as a
// banner even inside main, so the layout is asserted around a paragraph. With auth the header's
// user menu reads the session: the stub answers 404, a visitor.
function setup() {
  stubApi({})
  const router = createMemoryRouter(
    [
      {
        element: <AppMainLayout nav={NAV} />,
        children: [{ path: '/', element: <p>Home body</p> }],
      },
    ],
    { initialEntries: ['/'] },
  )
  render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('MainLayout', () => {
  it('renders the skip link first, then the banner, then the one main with the page', () => {
    setup()

    const skip = screen.getByRole('link', { name: 'Skip to content' })
    const banner = screen.getByRole('banner')
    const main = screen.getByRole('main')
    expect(skip).toHaveAttribute('href', '#main')
    expect(skip.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getAllByRole('link')[0]).toBe(skip)
    expect(main).toContainElement(screen.getByText('Home body'))
  })

  it('has exactly one main and one Main navigation, and no contentinfo landmark', () => {
    setup()

    expect(screen.getAllByRole('main')).toHaveLength(1)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Home',
      'Posts',
    ])
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })

  it('keeps the Main navigation in the banner', () => { // @nosidenav
  it('keeps the Main navigation beside main, outside the banner', () => { // @sidenav
    setup()

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(screen.getByRole('banner')).toContainElement(nav) // @nosidenav
    expect(screen.getByRole('banner')).not.toContainElement(nav) // @sidenav
    expect(nav.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy() // @sidenav
  })

  it('puts the skip link first in the tab order', async () => {
    setup()

    await userEvent.tab()

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus()
  })

  // jsdom does not follow a fragment link, so this asserts the link target and that main can take
  // focus; the e2e moves it for real.
  it('points the skip link at a focusable main', () => {
    setup()

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')
  })
})
