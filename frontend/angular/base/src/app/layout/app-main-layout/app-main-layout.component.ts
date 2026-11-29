import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { RouterOutlet } from '@angular/router'

import { NAV_ENTRIES } from '@app/core/config/nav.token'
import { SkipLinkDirective } from '@app/shared/directives/skip-link.directive'
import { TranslatePipe } from '@app/shared/pipes/translate.pipe'

import { AppHeaderComponent } from '../app-header/app-header.component'
import { AppInstallHintComponent } from '../app-install-hint/app-install-hint.component' // @pwa
import { AppSideNavComponent } from '../app-side-nav/app-side-nav.component' // @sidenav

// The frame of every screen outside the auth group, in DOM order: the skip link, the header, the
// side nav (app, admin), the page's one <main id="main">. The toast outlet is app.component's. The
// nav table arrives through the NAV_ENTRIES token, because layout/ may not import app/. `main` has
// no width or padding; a page gets its container from `app-page`, and a full-bleed page leaves it
// out.
@Component({
  selector: 'app-main-layout',
  imports: [
    AppHeaderComponent,
    AppInstallHintComponent, // @pwa
    AppSideNavComponent, // @sidenav
    RouterOutlet,
    SkipLinkDirective,
    TranslatePipe,
  ],
  templateUrl: './app-main-layout.component.html',
  styleUrl: './app-main-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppMainLayoutComponent {
  protected readonly nav = inject(NAV_ENTRIES)
}
