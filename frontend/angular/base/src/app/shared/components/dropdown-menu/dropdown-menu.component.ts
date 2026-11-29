import { CdkMenu, CdkMenuGroup, CdkMenuItem, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu'
import type { ConnectedPosition } from '@angular/cdk/overlay'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'

import type { MenuGroup } from '@app/models/menu/interface'

import { TranslatePipe } from '../../pipes/translate.pipe'
import { uniqueId } from '../../utils/unique-id'
import { IconComponent } from '../icon/icon.component'

// Below the trigger, its start or end edge aligned with the trigger's; above it when the viewport
// has no room below. `start` and `end` follow the document direction.
const POSITIONS: Record<'start' | 'end', ConnectedPosition[]> = {
  start: [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  ],
  end: [
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
  ],
}

// A trigger button and the menu it opens, on the CDK menu: role="menu" with menuitem and
// menuitemradio rows, arrow keys and typeahead, Escape and a click outside to close, focus back on
// the trigger. Presentational: the rows arrive as `groups` (keys of the copy table), a radio or an
// action runs its own callback, and the projected content is the trigger's face. `label` is the
// trigger's accessible name and must contain any text the face shows; `heading` is an optional
// line of plain text above the rows (an account's email).
@Component({
  selector: 'app-dropdown-menu',
  imports: [
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItem,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    IconComponent,
    RouterLink,
    TranslatePipe,
  ],
  templateUrl: './dropdown-menu.component.html',
  styleUrl: './dropdown-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownMenuComponent {
  readonly label = input.required<string>()
  readonly groups = input<readonly MenuGroup[]>([])
  readonly heading = input<string | null>(null)
  readonly align = input<'start' | 'end'>('end')

  protected readonly id = uniqueId('dropdown-menu')
  protected readonly positions = computed(() => POSITIONS[this.align()])
}
