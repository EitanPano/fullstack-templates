import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'

import { provideTestTranslator } from '@app/core/i18n/translator.testing'

import { AppSideNavComponent } from './app-side-nav.component'

describe('AppSideNavComponent', () => {
  it('is the Main navigation holding the menu of the entries it is given', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideTestTranslator()] })
    const fixture = TestBed.createComponent(AppSideNavComponent)
    fixture.componentRef.setInput('entries', [{ path: '/', labelKey: 'nav.home' }])
    await fixture.whenStable()
    const nav = (fixture.nativeElement as HTMLElement).querySelector('nav')
    expect(nav?.getAttribute('aria-label')).toBe('Main')
    expect(nav?.querySelector('app-menu a')?.textContent.trim()).toBe('Home')
  })
})
