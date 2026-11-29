import type { Component } from 'vue'

import AppInstallButton from '../app-install-button/app-install-button.vue' // @pwa
import AppLanguageMenu from '../app-language-menu/app-language-menu.vue' // @i18n
import AppThemeMenu from '../app-theme-menu/app-theme-menu.vue'
import AppUserMenu from '../app-user-menu/app-user-menu.vue' // @server:auth

// The header's controls that a flag or the server's auth brings. A .vue file imports no file that
// a flag removes (its markers are template blocks only, ADR 0008), so each one is a marked line
// here and absent without its flag.
type Parts = {
  install?: Component
  language?: Component
  user?: Component
}

const PARTS: Parts = {
  install: AppInstallButton, // @pwa
  language: AppLanguageMenu, // @i18n
  user: AppUserMenu, // @server:auth
}

// The controls at the end of the header, in order: the install button, then the user menu with
// the server's auth; without it the theme and language menus inline (the user menu holds them
// otherwise).
export const HEADER_CONTROLS: readonly Component[] = (
  PARTS.user ? [PARTS.install, PARTS.user] : [PARTS.install, AppThemeMenu, PARTS.language]
).filter((part): part is Component => part !== undefined)
