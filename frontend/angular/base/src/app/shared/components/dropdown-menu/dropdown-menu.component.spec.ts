import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'

import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import type { MenuGroup } from '@app/models/menu/interface'

import { DropdownMenuComponent } from './dropdown-menu.component'

const pick = vi.fn<(choice: string) => void>()
const act = vi.fn<() => void>()

const GROUPS: MenuGroup[] = [
  { items: [{ kind: 'link', labelKey: 'nav.home', link: '/' }] },
  {
    labelKey: 'theme.label',
    items: [
      { kind: 'radio', labelKey: 'theme.light', checked: true, run: () => {
        pick('light')
      } },
      { kind: 'radio', labelKey: 'theme.dark', checked: false, run: () => {
        pick('dark')
      } },
    ],
  },
  { items: [{ kind: 'action', labelKey: 'actions.retry', run: act }] },
]

async function render(heading: string | null = null) {
  pick.mockClear()
  act.mockClear()
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideTestTranslator()] })
  const fixture = TestBed.createComponent(DropdownMenuComponent)
  fixture.componentRef.setInput('label', 'Theme')
  fixture.componentRef.setInput('groups', GROUPS)
  fixture.componentRef.setInput('heading', heading)
  await fixture.whenStable()
  const trigger = (fixture.nativeElement as HTMLElement).querySelector('button')
  if (!trigger) throw new Error('no trigger')
  const open = async () => {
    trigger.click()
    await fixture.whenStable()
    return document.querySelector<HTMLElement>('[role="menu"]')
  }
  return { fixture, trigger, open }
}

describe('DropdownMenuComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('names the trigger by its label and keeps the menu closed until it is pressed', async () => {
    const { trigger, open } = await render()
    expect(trigger.getAttribute('aria-label')).toBe('Theme')
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(document.querySelector('[role="menu"]')).toBeNull()
    const menu = await open()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(menu?.querySelector('a[role="menuitem"]')?.getAttribute('href')).toBe('/')
  })

  it('labels a named group and marks the checked radio', async () => {
    const { open } = await render()
    const menu = await open()
    const group = menu?.querySelectorAll('[role="group"]')[1]
    const labelId = group?.getAttribute('aria-labelledby') ?? ''
    expect(document.getElementById(labelId)?.textContent.trim()).toBe('Theme')
    const radios = Array.from(group?.querySelectorAll('[role="menuitemradio"]') ?? [])
    expect(radios.map((radio) => radio.textContent.trim())).toEqual(['Light', 'Dark'])
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['true', 'false'])
  })

  it('runs a radio choice and closes the menu', async () => {
    const { fixture, open } = await render()
    const menu = await open()
    Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])
      .find((radio) => radio.textContent.includes('Dark'))
      ?.click()
    await fixture.whenStable()
    expect(pick).toHaveBeenCalledWith('dark')
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })

  it('runs an action', async () => {
    const { fixture, open } = await render()
    const menu = await open()
    Array.from(menu?.querySelectorAll<HTMLElement>('button[role="menuitem"]') ?? [])
      .find((item) => item.textContent.includes('Try again'))
      ?.click()
    await fixture.whenStable()
    expect(act).toHaveBeenCalledOnce()
  })

  it('shows the heading above the rows only when given', async () => {
    const first = await render()
    expect((await first.open())?.querySelector('.dropdown-menu__heading')).toBeNull()
    TestBed.resetTestingModule()
    const second = await render('ada@example.com')
    expect((await second.open())?.querySelector('.dropdown-menu__heading')?.textContent).toBe(
      'ada@example.com',
    )
  })
})
