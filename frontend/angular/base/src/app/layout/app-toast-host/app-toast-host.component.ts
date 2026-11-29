import { Overlay } from '@angular/cdk/overlay'
import { TemplatePortal } from '@angular/cdk/portal'
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core'

import { NotificationService } from '@app/core/providers/notification.service'
import { ToastComponent } from '@app/shared/components/toast/toast.component'

// The mounted toast outlet: it puts `app-toast` with the notification queue on a CDK overlay pane
// at the bottom end of the viewport once, at start, so the live region exists before the first
// toast lands in it. The pane sits in the overlay container, beside any open dialog, so a toast is
// still announced while a modal hides the page. Mounted once, in app.component.html.
@Component({
  selector: 'app-toast-host',
  imports: [ToastComponent],
  templateUrl: './app-toast-host.component.html',
  styleUrl: './app-toast-host.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppToastHostComponent {
  protected readonly notifications = inject(NotificationService)
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel')

  constructor() {
    const overlay = inject(Overlay)
    const container = inject(ViewContainerRef)
    const pane = overlay.create({
      positionStrategy: overlay.position().global().bottom().end(),
      panelClass: 'toast-overlay',
    })
    inject(DestroyRef).onDestroy(() => {
      pane.dispose()
    })
    afterNextRender(() => {
      pane.attach(new TemplatePortal(this.panel(), container))
    })
  }
}
