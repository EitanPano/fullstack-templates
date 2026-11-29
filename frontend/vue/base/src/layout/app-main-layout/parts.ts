import type { Component } from 'vue'

import AppSideNav from '../app-side-nav/app-side-nav.vue' // @sidenav

// The frame's part that the frontend's type brings: the side nav of `app` and `admin`. A .vue file
// imports no file that a selection removes (ADR 0008), so it is a marked line here, absent for a
// header-nav type.
type Parts = { sideNav?: Component }

export const PARTS: Parts = {
  sideNav: AppSideNav, // @sidenav
}
