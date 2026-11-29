import { TestBed } from '@angular/core/testing'

import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import { NotificationService } from '@app/core/providers/notification.service'

import { AppToastHostComponent } from './app-toast-host.component'

const overlay = () => document.querySelector('.cdk-overlay-container')

async function render() {
  TestBed.configureTestingModule({ providers: [provideTestTranslator()] })
  const fixture = TestBed.createComponent(AppToastHostComponent)
  await fixture.whenStable()
  return { fixture, notifications: TestBed.inject(NotificationService) }
}

describe('AppToastHostComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
    vi.useRealTimers()
  })

  it('mounts the empty live region on the overlay before any toast', async () => {
    await render()
    expect(overlay()?.querySelector('.toast-list[aria-live="polite"]')).not.toBeNull()
    expect(overlay()?.querySelectorAll('.toast').length).toBe(0)
  })

  it('renders the queue through the toast component on the overlay', async () => {
    const { fixture, notifications } = await render()
    notifications.showSuccess('auth.otp.description', { email: 'ada@example.com' })
    notifications.showError('errors.unexpected')
    await fixture.whenStable()
    const items = Array.from(overlay()?.querySelectorAll('.toast') ?? [])
    expect(items.map((item) => item.getAttribute('role'))).toEqual(['status', 'alert'])
    expect(items[0]?.textContent).toContain('a six-digit code to ada@example.com')
  })

  it('dismisses when the toast close button is pressed', async () => {
    const { fixture, notifications } = await render()
    notifications.showInfo('errors.title')
    await fixture.whenStable()
    overlay()?.querySelector<HTMLButtonElement>('.toast button')?.click()
    await fixture.whenStable()
    expect(notifications.toasts().length).toBe(0)
    expect(overlay()?.querySelectorAll('.toast').length).toBe(0)
  })

  it('holds the countdown while the pointer is on the list and releases it when it leaves', async () => {
    const { notifications } = await render()
    vi.useFakeTimers()
    notifications.showSuccess('errors.title')
    TestBed.tick()
    const list = overlay()?.querySelector('.toast-list')
    list?.dispatchEvent(new MouseEvent('mouseenter'))
    vi.advanceTimersByTime(10_000)
    expect(notifications.toasts().length).toBe(1)
    list?.dispatchEvent(new MouseEvent('mouseleave'))
    vi.advanceTimersByTime(4000)
    expect(notifications.toasts().length).toBe(0)
  })

  it('releases the hold when the focused dismiss button is removed by dismissing', async () => {
    const { notifications } = await render()
    vi.useFakeTimers()
    notifications.showInfo('errors.title')
    notifications.showSuccess('errors.description')
    TestBed.tick()
    const button = overlay()?.querySelector<HTMLButtonElement>('.toast button')
    button?.focus()
    button?.click()
    TestBed.tick()
    expect(notifications.toasts().length).toBe(1)
    vi.advanceTimersByTime(4000)
    expect(notifications.toasts().length).toBe(0)
  })
})
