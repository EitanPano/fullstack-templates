import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core'

import type { MenuGroup } from '@app/models/menu/interface'
import { DropdownMenuComponent } from '@app/shared/components/dropdown-menu/dropdown-menu.component'
import { IconComponent } from '@app/shared/components/icon/icon.component'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'
import { AuthStore } from '@app/store/auth.store'

import { injectLanguageGroup } from '../app-language-menu/app-language-menu.component' // @i18n
import { injectThemeGroup } from '../app-theme-menu/app-theme-menu.component'

// The one account control, signed out and in: a button named Account menu (with the initials
// once signed in) that opens one menu. Signed out: Login, Signup, Theme, Language. Signed in: the
// email as its heading, Settings when `settingsLink` is given, Theme, Language, Logout.
@Component({
  selector: 'app-user-menu',
  imports: [DropdownMenuComponent, IconComponent, TranslatePipe],
  templateUrl: './app-user-menu.component.html',
  styleUrl: './app-user-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppUserMenuComponent {
  // The route of a settings page; the template has none, so it passes nothing.
  readonly settingsLink = input<string | null>(null)

  protected readonly auth = inject(AuthStore)
  private readonly theme = injectThemeGroup()
  private readonly language = injectLanguageGroup() // @i18n

  // Two letters of the address stand in for a photo.
  protected readonly initials = computed(() =>
    (this.auth.user()?.email ?? '').slice(0, 2).toUpperCase(),
  )

  protected readonly groups = computed<readonly MenuGroup[]>(() => {
    const preferences = [this.theme()]
    preferences.push(this.language()) // @i18n
    if (!this.auth.isLoggedIn()) {
      return [
        {
          items: [
            { kind: 'link', labelKey: 'auth.menu.login', link: '/auth/login' },
            { kind: 'link', labelKey: 'auth.menu.signup', link: '/auth/signup' },
          ],
        },
        ...preferences,
      ]
    }
    const settings = this.settingsLink()
    return [
      ...(settings ? [{ items: [{ kind: 'link' as const, labelKey: 'auth.menu.settings', link: settings }] }] : []),
      ...preferences,
      {
        items: [
          {
            kind: 'action',
            labelKey: 'auth.menu.logout',
            run: () => {
              void this.auth.logout()
            },
          },
        ],
      },
    ]
  })
}
