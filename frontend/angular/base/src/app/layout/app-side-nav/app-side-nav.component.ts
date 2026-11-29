import { ChangeDetectionStrategy, Component, input } from '@angular/core'

import type { NavEntry } from '@app/models/nav/interface'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'

import { AppMenuComponent } from '../app-menu/app-menu.component'

// The side nav of an `app` or `admin` frontend: the Main navigation as a column beside `main`,
// from the tablet width up. On a phone it is hidden and the header's sheet holds the same menu.
@Component({
  selector: 'app-side-nav',
  imports: [AppMenuComponent, TranslatePipe],
  templateUrl: './app-side-nav.component.html',
  styleUrl: './app-side-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppSideNavComponent {
  readonly entries = input.required<readonly NavEntry[]>()
}
