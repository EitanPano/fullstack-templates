import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'

import { provideTestTranslator } from './core/i18n/translator.testing'

import { AppComponent } from './app.component'

describe('AppComponent', () => {
  it('renders the router outlet and the toast outlet', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideTestTranslator()],
    }).compileComponents()
    const fixture = TestBed.createComponent(AppComponent)
    await fixture.whenStable()
    const element = fixture.nativeElement as HTMLElement
    expect(element.querySelector('router-outlet')).not.toBeNull()
    expect(element.querySelector('app-toast-host')).not.toBeNull()
  })
})
