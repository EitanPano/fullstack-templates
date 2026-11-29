import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { AppMenu } from '@/layout/app-menu/app-menu'

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/post', label: 'Posts' },
]

function setup(route: string, onNavigate?: () => void) {
  render(
    <MemoryRouter initialEntries={[route]}>
      <AppMenu nav={NAV} onNavigate={onNavigate} />
    </MemoryRouter>,
  )
}

describe('Menu', () => {
  it('renders every entry of the nav table as a link, in order', () => {
    setup('/')

    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(['Home', 'Posts'])
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/post'])
  })

  it('marks the current entry, and Home only on the index route', () => {
    setup('/post/1')

    expect(screen.getByRole('link', { name: 'Posts' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('renders no link for an empty table', () => {
    render(
      <MemoryRouter>
        <AppMenu nav={[]} />
      </MemoryRouter>,
    )

    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('calls onNavigate when an entry is chosen', async () => {
    const onNavigate = vi.fn()
    setup('/', onNavigate)

    await userEvent.click(screen.getByRole('link', { name: 'Posts' }))

    expect(onNavigate).toHaveBeenCalledOnce()
  })
})
