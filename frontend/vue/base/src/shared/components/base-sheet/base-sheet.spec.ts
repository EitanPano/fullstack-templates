import { screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { renderWithApp } from '@/testing/render'

import BaseSheet from './base-sheet.vue'

describe('BaseSheet', () => {
  it('renders nothing while closed', async () => {
    await renderWithApp(BaseSheet, { props: { open: false, title: 'Navigation' } })

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('is a dialog named by its title, with the slot as its body', async () => {
    await renderWithApp(BaseSheet, {
      props: { open: true, title: 'Navigation' },
      slots: { default: '<p>Body text</p>' },
    })

    const dialog = await screen.findByRole('dialog', { name: 'Navigation' })
    expect(dialog).toHaveClass('sheet')
    expect(dialog).toHaveAttribute('data-state', 'open')
    expect(within(dialog).getByRole('heading', { level: 2, name: 'Navigation' })).toBeVisible()
    expect(within(dialog).getByText('Body text')).toBeInTheDocument()
  })

  it('asks to close from its close button', async () => {
    const view = await renderWithApp(BaseSheet, { props: { open: true, title: 'Navigation' } })

    await userEvent.click(await screen.findByRole('button', { name: 'Close' }))

    expect(view.emitted('update:open')).toEqual([[false]])
  })

  it('asks to close on Escape', async () => {
    const view = await renderWithApp(BaseSheet, { props: { open: true, title: 'Navigation' } })
    await screen.findByRole('dialog')

    await userEvent.keyboard('{Escape}')

    await vi.waitFor(() => {
      expect(view.emitted('update:open')).toEqual([[false]])
    })
  })
})
