import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { AppSideNav } from '@/layout/app-side-nav/app-side-nav'

describe('SideNav', () => {
  it('is the Main navigation landmark holding every nav entry', () => {
    render(
      <MemoryRouter initialEntries={['/post']}>
        <AppSideNav
          nav={[
            { to: '/', label: 'Home' },
            { to: '/post', label: 'Posts' },
          ]}
        />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Home',
      'Posts',
    ])
    expect(within(nav).getByRole('link', { name: 'Posts' })).toHaveAttribute('aria-current', 'page')
  })

  it('renders the landmark with no links for an empty table', () => {
    render(
      <MemoryRouter>
        <AppSideNav nav={[]} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })
})
