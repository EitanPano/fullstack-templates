import { DestroyRef, Injectable, inject, signal } from '@angular/core'

import type { Toast, ToastAction } from '@app/models/notification/interface'
import type { ToastKind, ToastParams } from '@app/models/notification/type'

const TIMEOUT_MS: Record<ToastKind, number> = {
  success: 4000,
  info: 5000,
  warning: 6000,
  error: 8000,
}

// The time a toast has left, and the timer counting it down (none while the list is held).
interface Countdown {
  remainingMs: number
  startedAt: number
  timer: ReturnType<typeof setTimeout> | null
}

// The toast queue. A caller passes a key of the copy table (never raw text), so the toast follows
// the language. `layout/app-toast-host` renders the queue; this service owns no DOM. Call it from
// the handler that awaited the work, never from an interceptor. Timers pause while the list is
// hovered or focused (`hold`, WCAG 2.2.1) and resume afterwards.
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly queue = signal<readonly Toast[]>([])
  private readonly countdowns = new Map<number, Countdown>()
  private held = false
  private nextId = 1

  readonly toasts = this.queue.asReadonly()

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.countdowns.forEach(({ timer }) => {
        if (timer !== null) clearTimeout(timer)
      })
    })
  }

  showSuccess(messageKey: string, params?: ToastParams): number {
    return this.show('success', messageKey, params)
  }

  showError(messageKey: string, params?: ToastParams): number {
    return this.show('error', messageKey, params)
  }

  showInfo(messageKey: string, params?: ToastParams, action?: ToastAction): number {
    return this.show('info', messageKey, params, action)
  }

  showWarning(messageKey: string, params?: ToastParams, action?: ToastAction): number {
    return this.show('warning', messageKey, params, action)
  }

  dismiss(id: number): void {
    const countdown = this.countdowns.get(id)
    if (countdown?.timer != null) clearTimeout(countdown.timer)
    this.countdowns.delete(id)
    this.queue.update((toasts) => toasts.filter((toast) => toast.id !== id))
  }

  // Holds every countdown while the user reads or acts on the list, then restarts them with the
  // time they had left.
  hold(held: boolean): void {
    if (held === this.held) return
    this.held = held
    const now = Date.now()
    this.countdowns.forEach((countdown, id) => {
      if (held) {
        if (countdown.timer !== null) clearTimeout(countdown.timer)
        countdown.timer = null
        countdown.remainingMs = Math.max(0, countdown.remainingMs - (now - countdown.startedAt))
      } else {
        this.start(id, countdown)
      }
    })
  }

  private show(
    kind: ToastKind,
    messageKey: string,
    params?: ToastParams,
    action?: ToastAction,
  ): number {
    const id = this.nextId++
    // A toast with an action never times out (timeoutMs 0): the user has to answer it.
    const timeoutMs = action ? 0 : TIMEOUT_MS[kind]
    this.queue.update((toasts) => [
      ...toasts,
      {
        id,
        kind,
        messageKey,
        ...(params ? { params } : {}),
        ...(action ? { action } : {}),
        timeoutMs,
      },
    ])
    if (action) return id
    const countdown: Countdown = { remainingMs: timeoutMs, startedAt: Date.now(), timer: null }
    this.countdowns.set(id, countdown)
    if (!this.held) this.start(id, countdown)
    return id
  }

  private start(id: number, countdown: Countdown): void {
    countdown.startedAt = Date.now()
    countdown.timer = setTimeout(() => {
      this.dismiss(id)
    }, countdown.remainingMs)
  }
}
