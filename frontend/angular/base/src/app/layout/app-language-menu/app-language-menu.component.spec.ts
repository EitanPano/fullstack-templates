import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import { LanguageService } from '@app/core/i18n/language.service'
import { provideTestTranslator } from '@app/core/i18n/translator.testing'

import { AppLanguageMenuComponent, injectLanguageGroup } from './app-language-menu.component'

@Component({ template: '' })
class GroupHostComponent {
  readonly group = injectLanguageGroup()
}

describe('AppLanguageMenuComponent', () => {
  beforeEach(() => {
    localStorage.clear()
    TestBed.configureTestingModule({ providers: [provideTestTranslator()] })
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    document.documentElement.setAttribute('dir', 'ltr')
    document.documentElement.setAttribute('lang', 'en')
  })

  it('offers each language as the Language group, the active one checked', () => {
    const group = TestBed.createComponent(GroupHostComponent).componentInstance.group()
    expect(group.labelKey).toBe('language.label')
    expect(group.items.map((item) => item.labelKey)).toEqual([
      'language.name.en',
      'language.name.he',
    ])
    expect(group.items.map((item) => item.kind === 'radio' && item.checked)).toEqual([true, false])
  })

  it('switches the language and the direction from a choice', async () => {
    const language = TestBed.inject(LanguageService)
    const group = TestBed.createComponent(GroupHostComponent).componentInstance.group()
    const hebrew = group.items[1]
    if (hebrew.kind === 'radio') hebrew.run()
    await vi.waitFor(() => {
      expect(language.lang()).toBe('he')
    })
    expect(document.documentElement.getAttribute('dir')).toBe('rtl')
  })

  it('stands alone as a button named Language that opens the radio rows', async () => {
    const fixture = TestBed.createComponent(AppLanguageMenuComponent)
    await fixture.whenStable()
    const trigger = (fixture.nativeElement as HTMLElement).querySelector('button')
    expect(trigger?.getAttribute('aria-label')).toBe('Language')
    trigger?.click()
    await fixture.whenStable()
    const radios = Array.from(document.querySelectorAll('[role="menu"] [role="menuitemradio"]'))
    expect(radios.map((radio) => radio.textContent.trim())).toEqual(['English', 'עברית'])
  })
})
