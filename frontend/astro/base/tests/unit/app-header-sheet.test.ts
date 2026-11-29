// @vitest-environment jsdom
// components/app-header/app-header.ts: the phone's navigation sheet opens from the header button
// and closes on its close button, on the backdrop and on choosing an entry.
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { initAppHeader } from '../../src/components/app-header/app-header'

const MARKUP = `
  <header>
    <button data-app-header-open aria-label="Open navigation"></button>
    <dialog aria-label="Navigation" data-app-header-sheet>
      <div data-sheet-body>
        <button data-app-header-close aria-label="Close navigation"></button>
        <nav aria-label="Main"><ul><li><a href="/">Home</a></li></ul></nav>
      </div>
    </dialog>
  </header>`

// jsdom's dialog may lack showModal; the native one sets `open` the same way.
function stubDialog() {
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '')
  })
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.removeAttribute('open')
  })
}

function mount() {
  document.body.innerHTML = MARKUP
  const sheet = initAppHeader()[0] as HTMLDialogElement
  const open = () => document.querySelector<HTMLElement>('[data-app-header-open]')?.click()
  return { sheet, open }
}

beforeEach(() => {
  if (!('showModal' in HTMLDialogElement.prototype)) {
    Object.assign(HTMLDialogElement.prototype, { showModal() {}, close() {} })
  }
  stubDialog()
})

describe('initAppHeader', () => {
  it('opens the sheet from the header button', () => {
    const { sheet, open } = mount()
    expect(sheet.open).toBe(false)

    open()

    expect(sheet.open).toBe(true)
  })

  it('closes the sheet when an entry is chosen', () => {
    const { sheet, open } = mount()
    open()
    const link = sheet.querySelector('a') as HTMLAnchorElement
    link.addEventListener('click', (event) => event.preventDefault())

    link.click()

    expect(sheet.open).toBe(false)
  })

  it('closes on the close button and on the backdrop, not on a click inside', () => {
    const { sheet, open } = mount()
    open()
    sheet.querySelector<HTMLElement>('[data-sheet-body]')?.click()
    expect(sheet.open).toBe(true)

    sheet.querySelector<HTMLElement>('[data-app-header-close]')?.click()
    expect(sheet.open).toBe(false)

    open()
    sheet.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(sheet.open).toBe(false)
  })

  it('wires nothing on a page without a sheet', () => {
    document.body.innerHTML = '<header></header>'
    expect(initAppHeader()).toEqual([])
  })
})
