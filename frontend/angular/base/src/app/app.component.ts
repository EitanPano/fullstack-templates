import { Component } from '@angular/core'
import { RouterOutlet } from '@angular/router'

import { AppToastHostComponent } from './layout/app-toast-host/app-toast-host.component'

// The root: the routed frame (the main layout, or the auth group's own) and the one toast outlet,
// which both frames share.
@Component({
  selector: 'app-root',
  imports: [AppToastHostComponent, RouterOutlet],
  templateUrl: './app.component.html',
})
export class AppComponent {}
