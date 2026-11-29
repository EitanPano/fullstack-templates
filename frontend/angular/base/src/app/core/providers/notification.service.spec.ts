import { TestBed } from '@angular/core/testing'

import { provideTestTranslator } from '../i18n/translator.testing'
import { NotificationService } from './notification.service'

describe('NotificationService', () => {
  let notifications: NotificationService

  beforeEach(() => {
    vi.useFakeTimers()
    TestBed.configureTestingModule({ providers: [provideTestTranslator()] })
    notifications = TestBed.inject(NotificationService)
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    vi.useRealTimers()
  })

  it('queues a toast per kind and returns its id', () => {
    const ids = [
      notifications.showSuccess('errors.title'),
      notifications.showError('errors.title'),
      notifications.showInfo('errors.title'),
      notifications.showWarning('errors.title'),
    ]
    expect(new Set(ids).size).toBe(4)
    expect(notifications.toasts().map((toast) => toast.kind)).toEqual([
      'success',
      'error',
      'info',
      'warning',
    ])
  })

  it('dismisses by id', () => {
    const id = notifications.showInfo('errors.title')
    notifications.showInfo('errors.description')
    notifications.dismiss(id)
    expect(notifications.toasts().map((toast) => toast.messageKey)).toEqual(['errors.description'])
  })

  it('auto-dismisses after the timeout', () => {
    notifications.showSuccess('errors.title')
    expect(notifications.toasts().length).toBe(1)
    vi.advanceTimersByTime(4000)
    expect(notifications.toasts().length).toBe(0)
  })

  it('keeps an error longer than a success', () => {
    notifications.showError('errors.title')
    vi.advanceTimersByTime(4000)
    expect(notifications.toasts().length).toBe(1)
    vi.advanceTimersByTime(4000)
    expect(notifications.toasts().length).toBe(0)
  })

  it('pauses the countdown while the list is held and resumes with the time left', () => {
    notifications.showSuccess('errors.title')
    vi.advanceTimersByTime(3000)
    notifications.hold(true)
    vi.advanceTimersByTime(60000)
    expect(notifications.toasts().length).toBe(1)
    notifications.hold(false)
    vi.advanceTimersByTime(999)
    expect(notifications.toasts().length).toBe(1)
    vi.advanceTimersByTime(1)
    expect(notifications.toasts().length).toBe(0)
  })

  it('holds a toast that arrives while held, and starts it on release', () => {
    notifications.hold(true)
    notifications.showSuccess('errors.title')
    vi.advanceTimersByTime(10000)
    expect(notifications.toasts().length).toBe(1)
    notifications.hold(false)
    vi.advanceTimersByTime(4000)
    expect(notifications.toasts().length).toBe(0)
  })

  it('keeps a toast with an action until it is dismissed', () => {
    const run = vi.fn()
    const id = notifications.showInfo('errors.title', undefined, { labelKey: 'actions.retry', run })
    vi.advanceTimersByTime(60_000)
    expect(notifications.toasts().map((toast) => toast.action?.labelKey)).toEqual(['actions.retry'])
    notifications.dismiss(id)
    expect(notifications.toasts().length).toBe(0)
  })
})
