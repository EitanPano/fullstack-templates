import { Dialog, type DialogRef } from '@angular/cdk/dialog'
import { Overlay } from '@angular/cdk/overlay'
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  contentChild,
  effect,
  inject,
  input,
  model,
  untracked,
} from '@angular/core'

// A panel that slides over the page from the inline-start edge, on the CDK dialog: role="dialog"
// named by `label`, aria-modal, a focus trap, Escape and the backdrop to close, focus back on the
// control that opened it. `open` is two-way: the parent sets it, and the sheet sets it false when
// the user dismisses it. The content is the `<ng-template>` inside the tag, rendered fresh on each
// opening, so it keeps the parent's bindings.
@Component({
  selector: 'app-sheet',
  templateUrl: './sheet.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SheetComponent {
  readonly open = model(false)
  readonly label = input.required<string>()

  private readonly content = contentChild.required(TemplateRef)
  private readonly dialog = inject(Dialog)
  private readonly overlay = inject(Overlay)
  private ref: DialogRef | null = null

  constructor() {
    effect(() => {
      const open = this.open()
      untracked(() => {
        if (open) this.show()
        else this.ref?.close()
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.ref?.close()
    })
  }

  private show(): void {
    if (this.ref) return
    const ref = this.dialog.open(this.content(), {
      ariaLabel: this.label(),
      ariaModal: true,
      positionStrategy: this.overlay.position().global().start('0').top('0'),
      panelClass: 'sheet__panel',
      backdropClass: 'sheet__backdrop',
    })
    this.ref = ref
    ref.closed.subscribe(() => {
      this.ref = null
      this.open.set(false)
    })
  }
}
