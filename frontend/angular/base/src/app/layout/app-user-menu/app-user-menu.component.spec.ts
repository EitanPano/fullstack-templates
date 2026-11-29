import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'

import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import type { PublicUser } from '@app/models/user/type'
import { AuthStore } from '@app/store/auth.store'

import { AppUserMenuComponent } from './app-user-menu.component'

const logout = vi.fn<() => Promise<unknown>>(() => Promise.resolve({ ok: true }))
const user = signal<PublicUser | null>(null)
const ACCOUNT = { id: '1', email: 'ada@example.com', role: 'user' } as PublicUser

// The rows of the open menu, as the user meets them: the heading, each group's label, each row.
function rows(): string[] {
  const menu = document.querySelector('[role="menu"]')
  return Array.from(
    menu?.querySelectorAll('.dropdown-menu__heading, .dropdown-menu__label, [role^="menuitem"]') ??
      [],
  ).map((node) => node.textContent.trim())
}

async function render(account: PublicUser | null, settingsLink?: string) {
  logout.mockClear()
  user.set(account)
  localStorage.clear()
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideTestTranslator(),
      { provide: AuthStore, useValue: { user, isLoggedIn: () => user() !== null, logout } },
    ],
  })
  const fixture = TestBed.createComponent(AppUserMenuComponent)
  if (settingsLink !== undefined) fixture.componentRef.setInput('settingsLink', settingsLink)
  await fixture.whenStable()
  const trigger = (fixture.nativeElement as HTMLElement).querySelector('button')
  if (!trigger) throw new Error('no trigger')
  const open = async () => {
    trigger.click()
    await fixture.whenStable()
  }
  return { fixture, trigger, open }
}

// The Language group exists with the i18n flag only; the test reads what the build has.
const LANGUAGE = ['Language', 'English', 'עברית'] // @i18n
const LANGUAGE: string[] = [] // @noi18n
const THEME = ['Theme', 'Light', 'Dark', 'System']

describe('AppUserMenuComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('signed out: a button named Account menu with Login, Signup, Theme and Language', async () => {
    const { trigger, open } = await render(null)
    expect(trigger.getAttribute('aria-label')).toBe('Account menu')
    await open()
    expect(rows()).toEqual(['Login', 'Signup', ...THEME, ...LANGUAGE])
    const links = Array.from(document.querySelectorAll('[role="menu"] a'))
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/auth/login', '/auth/signup'])
  })

  it('signed in: the initials in the name, the email, Theme, Language and Logout', async () => {
    const { trigger, open } = await render(ACCOUNT)
    expect(trigger.getAttribute('aria-label')).toBe('Account menu, AD')
    expect(trigger.textContent.trim()).toBe('AD')
    await open()
    expect(rows()).toEqual(['ada@example.com', ...THEME, ...LANGUAGE, 'Logout'])
  })

  it('shows Settings only when a settings route is passed', async () => {
    const { open } = await render(ACCOUNT, '/settings')
    await open()
    expect(rows()).toEqual(['ada@example.com', 'Settings', ...THEME, ...LANGUAGE, 'Logout'])
    expect(document.querySelector('[role="menu"] a')?.getAttribute('href')).toBe('/settings')
  })

  it('runs the logout action from Logout and closes the menu', async () => {
    const { fixture, open } = await render(ACCOUNT)
    await open()
    Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
      .find((item) => item.textContent.includes('Logout'))
      ?.click()
    await fixture.whenStable()
    expect(logout).toHaveBeenCalledOnce()
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })
})
