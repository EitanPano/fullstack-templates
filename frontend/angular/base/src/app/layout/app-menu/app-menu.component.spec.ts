import { Component, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'

import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import type { NavEntry } from '@app/models/nav/interface'
import { ROLES } from '@app/shared/directives/has-role.directive'

import { AppMenuComponent } from './app-menu.component'

@Component({ template: '' })
class BlankComponent {}

const ENTRIES: NavEntry[] = [
  { path: '/', labelKey: 'nav.home' },
  { path: '/profile', labelKey: 'profile.title' },
  { path: '/admin', labelKey: 'role.admin', roles: ['admin'] },
]

async function render(url: string, roles: readonly string[] = []) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: BlankComponent }]),
      provideTestTranslator(),
      { provide: ROLES, useValue: signal(roles) },
    ],
  })
  await TestBed.inject(Router).navigateByUrl(url)
  const fixture = TestBed.createComponent(AppMenuComponent)
  fixture.componentRef.setInput('entries', ENTRIES)
  await fixture.whenStable()
  const element = fixture.nativeElement as HTMLElement
  const links = () => Array.from(element.querySelectorAll('a'))
  return { fixture, element, links }
}

describe('AppMenuComponent', () => {
  it('renders a link for every entry of the table it is given', async () => {
    const { links } = await render('/', ['admin'])
    expect(links().map((link) => link.getAttribute('href'))).toEqual(['/', '/profile', '/admin'])
    expect(links().map((link) => link.textContent.trim())).toEqual([
      'Home',
      'Your profile',
      'Administrator',
    ])
  })

  it('marks the current entry, and only it, with aria-current="page"', async () => {
    const { links } = await render('/profile')
    expect(links().map((link) => link.getAttribute('aria-current'))).toEqual([null, 'page'])
  })

  it('leaves out an entry whose roles the account lacks', async () => {
    const { links } = await render('/')
    expect(links().map((link) => link.getAttribute('href'))).toEqual(['/', '/profile'])
  })

  it('reports a chosen entry, so a sheet can close', async () => {
    const { fixture, links } = await render('/')
    const chosen: unknown[] = []
    fixture.componentInstance.navigated.subscribe(() => chosen.push(true))
    links()[1]?.click()
    expect(chosen).toHaveLength(1)
  })
})
