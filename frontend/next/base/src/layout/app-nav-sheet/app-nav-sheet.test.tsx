import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { AppNavSheet } from '@/layout/app-nav-sheet/app-nav-sheet'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/post', label: 'Posts' },
]

describe('AppNavSheet', () => {
  it('is closed until its button is pressed', () => {
    render(<AppNavSheet nav={NAV} />)

    expect(screen.getByRole('button', { name: 'Open navigation' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens the Navigation dialog holding every nav entry', async () => {
    render(<AppNavSheet nav={NAV} />)

    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    const dialog = screen.getByRole('dialog', { name: 'Navigation' })
    expect(dialog).toContainElement(screen.getByRole('link', { name: 'Home' }))
    expect(dialog).toContainElement(screen.getByRole('link', { name: 'Posts' }))
  })

  it('closes when an entry is chosen', async () => {
    render(<AppNavSheet nav={NAV} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    await userEvent.click(screen.getByRole('link', { name: 'Posts' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
