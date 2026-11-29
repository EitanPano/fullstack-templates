// @vitest-environment jsdom
// components/ui/toast/toast.ts: showing a toast, in a DOM. The theme menu's behaviour is
// theme-menu.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { showToast } from '../../src/components/ui/toast/toast'

beforeEach(() => {
  document.body.innerHTML = '<div data-toast-region></div>'
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('showToast', () => {
  it('adds a polite toast with the message and a dismiss button', () => {
    const toast = showToast('Saved.', 'success')

    expect(toast?.getAttribute('role')).toBe('status')
    expect(toast?.className).toContain('toast--success')
    expect(toast?.textContent).toContain('Saved.')
    expect(toast?.querySelector('button')?.getAttribute('aria-label')).toBe('Dismiss')
  })

  it('announces an error assertively and keeps it until it is dismissed', () => {
    const toast = showToast('Failed.', 'error')
    vi.advanceTimersByTime(60_000)

    expect(toast?.getAttribute('role')).toBe('alert')
    expect(document.contains(toast)).toBe(true)
    toast?.querySelector('button')?.click()
    expect(document.contains(toast)).toBe(false)
  })

  it('removes the others after their duration', () => {
    const toast = showToast('Hi.', 'info')
    vi.advanceTimersByTime(4999)
    expect(document.contains(toast)).toBe(true)
    vi.advanceTimersByTime(2)
    expect(document.contains(toast)).toBe(false)
  })

  it('returns null on a page without the region', () => {
    document.body.innerHTML = ''
    expect(showToast('x')).toBeNull()
  })
})
