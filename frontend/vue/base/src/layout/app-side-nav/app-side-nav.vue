<script setup lang="ts">
import type { NavEntry } from '@/models/nav/interface'

import AppMenu from '../app-menu/app-menu.vue'

// The side nav of the `app` and `admin` types: the main menu in a column beside `main`, from md
// up. Below md it is hidden and the header's `Open navigation` sheet holds the same menu.
defineProps<{ nav: readonly NavEntry[] }>()
</script>

<template>
  <nav class="side-nav" :aria-label="$t('nav.label')">
    <AppMenu :nav="nav" />
  </nav>
</template>

<style lang="scss" src="./app-side-nav.scss"></style>
