import { ChangeDetectionStrategy, Component, computed, inject, type Signal } from '@angular/core'

import { LanguageService } from '@app/core/i18n/language.service'
import type { MenuGroup } from '@app/models/menu/interface'
import { DropdownMenuComponent } from '@app/shared/components/dropdown-menu/dropdown-menu.component'
import { IconComponent } from '@app/shared/components/icon/icon.component'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'

// The languages as a menu group named Language: one radio row per copy table, each named in its
// own language, the active one checked. The standalone menu below and the user menu both render
// it. Choosing a row loads that table and mirrors the layout for a right-to-left language.
export function injectLanguageGroup(): Signal<MenuGroup> {
  const language = inject(LanguageService)
  return computed(() => ({
    labelKey: 'language.label',
    items: language.languages.map(({ code }) => ({
      kind: 'radio' as const,
      labelKey: `language.name.${code}`,
      checked: language.lang() === code,
      run: () => {
        void language.setLang(code)
      },
    })),
  }))
}

// The language control standing alone (a header without auth): a button named Language that
// opens the group.
@Component({
  selector: 'app-language-menu',
  imports: [DropdownMenuComponent, IconComponent, TranslatePipe],
  templateUrl: './app-language-menu.component.html',
  styleUrl: './app-language-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLanguageMenuComponent {
  private readonly group = injectLanguageGroup()

  protected readonly groups = computed(() => [this.group()])
}
