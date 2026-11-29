import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppMenu } from '@/layout/app-menu/app-menu'

// The router is a boundary: the current path is faked.
let pathname = '/'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/post', label: 'Posts' },
]

describe('AppMenu', () => {
  beforeEach(() => {
    pathname = '/'
  })

  it('renders every entry of the nav table as a link', () => {
    render(<AppMenu nav={NAV} />)

    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Posts' })).toHaveAttribute('href', '/post')
  })

  it('marks the current entry, and the home entry only on /', () => {
    pathname = '/post/42'
    render(<AppMenu nav={NAV} />)

    expect(screen.getByRole('link', { name: 'Posts' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('renders an empty list for an empty table', () => {
    render(<AppMenu nav={[]} />)

    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('calls onNavigate when an entry is chosen', async () => {
    const onNavigate = vi.fn()
    render(<AppMenu nav={NAV} orientation="vertical" onNavigate={onNavigate} />)

    await userEvent.click(screen.getByRole('link', { name: 'Posts' }))

    expect(onNavigate).toHaveBeenCalledTimes(1)
  })
})
