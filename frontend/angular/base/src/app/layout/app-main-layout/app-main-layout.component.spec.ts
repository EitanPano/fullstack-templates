import { Component, signal } from '@angular/core' // @server:auth
import { Component } from '@angular/core' // @noserver:auth
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'

import { NAV_ENTRIES } from '@app/core/config/nav.token'
import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import { AuthStore } from '@app/store/auth.store' // @server:auth

import { AppMainLayoutComponent } from './app-main-layout.component'

@Component({ template: '<p id="content">Hello</p>' })
class PlainPageComponent {}

async function render() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '', component: PlainPageComponent }]),
      provideTestTranslator(),
      { provide: NAV_ENTRIES, useValue: [{ path: '/', labelKey: 'nav.home' }] },
      // @server:auth-start
      {
        provide: AuthStore,
        useValue: { user: signal(null), isLoggedIn: () => false, logout: vi.fn() },
      },
      // @server:auth-end
    ],
  })
  const fixture = TestBed.createComponent(AppMainLayoutComponent)
  await TestBed.inject(Router).navigateByUrl('/')
  await fixture.whenStable()
  return fixture.nativeElement as HTMLElement
}

describe('AppMainLayoutComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('puts the skip link first, pointing at the one main that holds the route outlet', async () => {
    const element = await render()
    const skip = element.querySelector('a, button')
    expect(skip?.classList.contains('skip-link')).toBe(true)
    expect(skip?.getAttribute('href')).toBe('#main')
    expect(skip?.textContent).toBe('Skip to content')

    const mains = element.querySelectorAll('main')
    expect(mains).toHaveLength(1)
    expect(mains[0].id).toBe('main')
    expect(mains[0].getAttribute('tabindex')).toBe('-1')
    expect(mains[0].querySelector('#content')?.textContent).toBe('Hello')
    // The skip link comes before main in the document, so it is first in the tab order.
    expect(skip?.compareDocumentPosition(mains[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('renders the header between the skip link and main, and no footer', async () => {
    const element = await render()
    const header = element.querySelector('header')
    const main = element.querySelector('main')
    expect(header).not.toBeNull()
    expect(header?.compareDocumentPosition(main as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(header?.contains(main)).toBe(false)
    expect(element.querySelector('footer, [role="contentinfo"]')).toBeNull()
  })

  // @sidenav-start
  it('renders the side nav beside main, outside the header (app, admin)', async () => {
    const element = await render()
    const sideNav = element.querySelector('app-side-nav nav')
    expect(sideNav?.getAttribute('aria-label')).toBe('Main')
    expect(element.querySelector('header')?.contains(sideNav as Node)).toBe(false)
    expect(sideNav?.compareDocumentPosition(element.querySelector('main') as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })
  // @sidenav-end

  // @nosidenav-start
  it('renders no side nav: the header holds the navigation (site, platform)', async () => {
    const element = await render()
    expect(element.querySelector('app-side-nav')).toBeNull()
    expect(element.querySelector('header nav')?.getAttribute('aria-label')).toBe('Main')
  })
  // @nosidenav-end

  // @pwa-start
  it('renders the install hint above main', async () => {
    const element = await render()
    const hint = element.querySelector('app-install-hint')
    expect(hint?.compareDocumentPosition(element.querySelector('main') as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })
  // @pwa-end
})
