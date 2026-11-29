import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AppSideNav } from '@/layout/app-side-nav/app-side-nav'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

describe('AppSideNav', () => {
  it('is the Main navigation holding the nav table', () => {
    render(<AppSideNav nav={[{ href: '/', label: 'Home' }]} />)

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toContainElement(screen.getByRole('link', { name: 'Home' }))
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('renders no link for an empty table', () => {
    render(<AppSideNav nav={[]} />)

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })
})
