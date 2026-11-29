import { ChangeDetectionStrategy, Component, computed, inject, type Signal } from '@angular/core'

import { ThemeService, type ThemePreference } from '@app/core/providers/theme.service'
import type { MenuGroup } from '@app/models/menu/interface'
import { DropdownMenuComponent } from '@app/shared/components/dropdown-menu/dropdown-menu.component'
import { IconComponent, type IconName } from '@app/shared/components/icon/icon.component'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'

const CHOICES: readonly ThemePreference[] = ['light', 'dark', 'system']
const ICON: Record<ThemePreference, IconName> = { light: 'sun', dark: 'moon', system: 'monitor' }

// The theme choices as a menu group named Theme: Light, Dark and System as radio rows, the current
// one checked. The standalone menu below and the user menu both render it.
export function injectThemeGroup(): Signal<MenuGroup> {
  const theme = inject(ThemeService)
  return computed(() => ({
    labelKey: 'theme.label',
    items: CHOICES.map((choice) => ({
      kind: 'radio' as const,
      labelKey: `theme.${choice}`,
      checked: theme.preference() === choice,
      run: () => {
        theme.set(choice)
      },
    })),
  }))
}

// The theme control standing alone (a header without auth): a button named Theme, showing the
// current choice's icon, that opens the group.
@Component({
  selector: 'app-theme-menu',
  imports: [DropdownMenuComponent, IconComponent, TranslatePipe],
  templateUrl: './app-theme-menu.component.html',
  styleUrl: './app-theme-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppThemeMenuComponent {
  private readonly theme = inject(ThemeService)
  private readonly group = injectThemeGroup()

  protected readonly groups = computed(() => [this.group()])
  protected readonly icon = computed(() => ICON[this.theme.preference()])
}
