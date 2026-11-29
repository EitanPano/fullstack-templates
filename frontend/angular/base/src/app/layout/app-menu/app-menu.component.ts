import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core'
import { RouterLink, RouterLinkActive } from '@angular/router'

import type { NavEntry } from '@app/models/nav/interface'
import { ROLES } from '@app/shared/directives/has-role.directive'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'

// The navigation entries as a list of links, from the nav table it is given (`app/nav.ts`, through
// the NAV_ENTRIES token). The current entry carries aria-current="page"; an entry with `roles`
// shows only to an account holding one. The header, the side nav and the phone sheet render it;
// `navigated` tells the sheet to close.
@Component({
  selector: 'app-menu',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './app-menu.component.html',
  styleUrl: './app-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppMenuComponent {
  readonly entries = input.required<readonly NavEntry[]>()
  // A column (the side nav, the sheet) instead of a row (the header).
  readonly vertical = input(false)
  readonly navigated = output()

  private readonly roles = inject(ROLES)

  protected readonly visible = computed(() => {
    const held = this.roles()
    return this.entries().filter(
      (entry) => !entry.roles || entry.roles.some((role) => held.includes(role)),
    )
  })
}
