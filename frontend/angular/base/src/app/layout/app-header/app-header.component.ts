import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { RouterLink } from '@angular/router'

import { DISPLAY_NAME } from '@app/core/config/constants'
import type { NavEntry } from '@app/models/nav/interface'
import { ButtonComponent } from '@app/shared/components/button/button.component'
import { IconComponent } from '@app/shared/components/icon/icon.component'
import { SheetComponent } from '@app/shared/components/sheet/sheet.component'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'

import { AppInstallButtonComponent } from '../app-install-button/app-install-button.component' // @pwa
import { AppLanguageMenuComponent } from '../app-language-menu/app-language-menu.component' // @i18n
import { AppMenuComponent } from '../app-menu/app-menu.component'
import { AppThemeMenuComponent } from '../app-theme-menu/app-theme-menu.component' // @noserver:auth
import { AppUserMenuComponent } from '../app-user-menu/app-user-menu.component' // @server:auth

// The banner of every type: the brand (the display name linking home, styled by the theme tokens
// only), the Main navigation on a site or platform (a side nav holds it on an app or admin), and
// the controls at the end: the user menu with auth, else the theme and language menus. On a phone
// the navigation moves into a sheet that the Open navigation button opens.
@Component({
  selector: 'app-header',
  imports: [
    AppInstallButtonComponent, // @pwa
    AppLanguageMenuComponent, // @i18n
    AppMenuComponent,
    AppThemeMenuComponent, // @noserver:auth
    AppUserMenuComponent, // @server:auth
    ButtonComponent,
    IconComponent,
    RouterLink,
    SheetComponent,
    TranslatePipe,
  ],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeaderComponent {
  readonly entries = input.required<readonly NavEntry[]>()

  protected readonly name = DISPLAY_NAME
  protected readonly navOpen = signal(false)
  // The language menu stands in the header only without auth; with auth it is a group of the
  // user menu.
  protected readonly inlineLanguage = true // @noserver:auth
  protected readonly inlineLanguage = false // @server:auth
}
