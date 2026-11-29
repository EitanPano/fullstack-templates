import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import { provideTestTranslator } from '@app/core/i18n/translator.testing'
import { ThemeService } from '@app/core/providers/theme.service'

import { AppThemeMenuComponent, injectThemeGroup } from './app-theme-menu.component'

@Component({ template: '' })
class GroupHostComponent {
  readonly group = injectThemeGroup()
}

describe('AppThemeMenuComponent', () => {
  beforeEach(() => {
    localStorage.clear()
    TestBed.configureTestingModule({ providers: [provideTestTranslator()] })
  })

  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('offers Light, Dark and System as the Theme group, the current one checked', () => {
    TestBed.inject(ThemeService).set('dark')
    const group = TestBed.createComponent(GroupHostComponent).componentInstance.group()
    expect(group.labelKey).toBe('theme.label')
    expect(group.items.map((item) => item.labelKey)).toEqual([
      'theme.light',
      'theme.dark',
      'theme.system',
    ])
    expect(group.items.map((item) => item.kind === 'radio' && item.checked)).toEqual([
      false,
      true,
      false,
    ])
  })

  it('sets the theme from a choice', () => {
    const theme = TestBed.inject(ThemeService)
    theme.set('light')
    const group = TestBed.createComponent(GroupHostComponent).componentInstance.group()
    const system = group.items[2]
    if (system.kind === 'radio') system.run()
    expect(theme.preference()).toBe('system')
  })

  it('stands alone as a button named Theme that opens the radio rows', async () => {
    const fixture = TestBed.createComponent(AppThemeMenuComponent)
    await fixture.whenStable()
    const trigger = (fixture.nativeElement as HTMLElement).querySelector('button')
    expect(trigger?.getAttribute('aria-label')).toBe('Theme')
    trigger?.click()
    await fixture.whenStable()
    const radios = Array.from(document.querySelectorAll('[role="menu"] [role="menuitemradio"]'))
    expect(radios.map((radio) => radio.textContent.trim())).toEqual(['Light', 'Dark', 'System'])
  })
})
