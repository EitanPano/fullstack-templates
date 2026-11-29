import type { Component } from 'vue'

import AppLanguageMenu from '../app-language-menu/app-language-menu.vue' // @i18n

// The user menu's group that the `i18n` flag brings. A .vue file imports no file that a flag
// removes (ADR 0008), so it is a marked line here, absent without the flag.
type Parts = { language?: Component }

export const PARTS: Parts = {
  language: AppLanguageMenu, // @i18n
}
