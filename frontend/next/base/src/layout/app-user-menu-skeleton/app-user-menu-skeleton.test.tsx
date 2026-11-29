import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AppUserMenuSkeleton } from '@/layout/app-user-menu-skeleton/app-user-menu-skeleton'

describe('AppUserMenuSkeleton', () => {
  it('is a hidden placeholder in the shape of the trigger', () => {
    const { container } = render(<AppUserMenuSkeleton />)

    const bar = container.firstElementChild
    expect(bar).toHaveClass('user-menu-skeleton')
    expect(bar).toHaveAttribute('aria-hidden', 'true')
  })

  it('announces nothing: the page keeps the only status regions', () => {
    const { container } = render(<AppUserMenuSkeleton />)

    expect(container.querySelector('[role]')).toBeNull()
  })
})
