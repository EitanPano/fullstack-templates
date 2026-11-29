import { Component, signal } from '@angular/core' // @server:auth
import { Component } from '@angular/core' // @noserver:auth
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'

import { DISPLAY_NAME } from '@app/core/config/constants'
import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import type { PublicUser } from '@app/models/user/type' // @server:auth
import { AuthStore } from '@app/store/auth.store' // @server:auth

import { AppHeaderComponent } from './app-header.component'

@Component({ template: '' })
class BlankComponent {}

const user = signal<PublicUser | null>(null) // @server:auth

async function render() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: BlankComponent }]),
      provideTestTranslator(),
      // @server:auth-start
      {
        provide: AuthStore,
        useValue: { user, isLoggedIn: () => user() !== null, logout: vi.fn() },
      },
      // @server:auth-end
    ],
  })
  await TestBed.inject(Router).navigateByUrl('/elsewhere')
  const fixture = TestBed.createComponent(AppHeaderComponent)
  fixture.componentRef.setInput('entries', [{ path: '/', labelKey: 'nav.home' }])
  await fixture.whenStable()
  const element = fixture.nativeElement as HTMLElement
  const banner = element.querySelector('header')
  if (!banner) throw new Error('no header')
  const controls = () =>
    // The phone's Open navigation sits with the controls but opens the nav, not a control's menu.
    Array.from(banner.querySelectorAll('.header__controls button'))
      .filter((button) => !button.closest('.header__open'))
      .map((button) => button.getAttribute('aria-label'),
    )
  return { fixture, banner, controls }
}

describe('AppHeaderComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('opens with the brand: the display name linking home', async () => {
    const { banner } = await render()
    const brand = banner.querySelector('a.header__brand')
    expect(brand?.getAttribute('href')).toBe('/')
    expect(brand?.textContent.trim()).toBe(DISPLAY_NAME)
    expect(banner.querySelector('a')).toBe(brand)
    // The brand comes first in the tab order too: Open navigation sits with the controls.
    expect(banner.querySelector('a, button')).toBe(brand)
  })

  // @nosidenav-start
  it('holds the Main navigation with the menu (site, platform)', async () => {
    const { banner } = await render()
    const nav = banner.querySelector('nav')
    expect(nav?.getAttribute('aria-label')).toBe('Main')
    expect(nav?.querySelector('app-menu a')?.getAttribute('href')).toBe('/')
  })
  // @nosidenav-end

  // @sidenav-start
  it('holds no navigation: the side nav does (app, admin)', async () => {
    const { banner } = await render()
    expect(banner.querySelector('nav')).toBeNull()
  })
  // @sidenav-end

  // @server:auth-start
  it('holds the user menu alone as its control', async () => {
    const { controls } = await render()
    expect(controls()).toEqual(['Account menu'])
  })
  // @server:auth-end

  // @noserver:auth-start
  it('holds the theme and language menus as its controls', async () => {
    const { controls } = await render()
    expect(controls()).toEqual(['Theme', 'Language']) // @i18n
    expect(controls()).toEqual(['Theme']) // @noi18n
  })
  // @noserver:auth-end

  it('opens the navigation sheet from Open navigation and closes it on a choice', async () => {
    const { fixture, banner } = await render()
    const open = banner.querySelector<HTMLButtonElement>('.header__open button')
    expect(open?.getAttribute('aria-label')).toBe('Open navigation')
    open?.click()
    await fixture.whenStable()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    expect(dialog?.getAttribute('aria-label')).toBe('Navigation')
    expect(open?.getAttribute('aria-expanded')).toBe('true')
    const link = dialog?.querySelector<HTMLAnchorElement>('nav[aria-label="Main"] a')
    expect(link?.getAttribute('href')).toBe('/')
    link?.click()
    await fixture.whenStable()
    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    })
    expect(open?.getAttribute('aria-expanded')).toBe('false')
  })
})
