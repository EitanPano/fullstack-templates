import { Component, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import { SheetComponent } from './sheet.component'

@Component({
  imports: [SheetComponent],
  template: `
    <app-sheet label="Navigation" [(open)]="open">
      <ng-template><a class="entry" href="/">Home</a></ng-template>
    </app-sheet>
  `,
})
class HostComponent {
  readonly open = signal(false)
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent)
  await fixture.whenStable()
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
  const setOpen = async (open: boolean) => {
    fixture.componentInstance.open.set(open)
    await fixture.whenStable()
  }
  return { fixture, dialog, setOpen }
}

describe('SheetComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('renders nothing while closed', async () => {
    const { dialog } = await render()
    expect(dialog()).toBeNull()
  })

  it('opens a named modal dialog holding the content, and closes when the parent says so', async () => {
    const { dialog, setOpen } = await render()
    await setOpen(true)
    expect(dialog()?.getAttribute('aria-label')).toBe('Navigation')
    expect(dialog()?.getAttribute('aria-modal')).toBe('true')
    expect(dialog()?.querySelector('a.entry')?.textContent).toBe('Home')
    await setOpen(false)
    await vi.waitFor(() => {
      expect(dialog()).toBeNull()
    })
  })

  it('reports a dismissal through open', async () => {
    const { fixture, dialog, setOpen } = await render()
    await setOpen(true)
    dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }))
    await vi.waitFor(() => {
      expect(fixture.componentInstance.open()).toBe(false)
    })
    await fixture.whenStable()
    expect(dialog()).toBeNull()
  })
})
