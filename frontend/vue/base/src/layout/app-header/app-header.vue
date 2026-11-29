<script setup lang="ts">
import { ref } from 'vue'

import { DISPLAY_NAME } from '@/core/config/constants'
import type { NavEntry } from '@/models/nav/interface'
import BaseButton from '@/shared/components/base-button/base-button.vue'
import BaseIcon from '@/shared/components/base-icon/base-icon.vue'
import BaseSheet from '@/shared/components/base-sheet/base-sheet.vue'

import AppMenu from '../app-menu/app-menu.vue'
import { HEADER_CONTROLS } from './parts'

// The banner: the brand (the display name linking home, theme tokens only, no decoration; the
// first frontend task restyles or replaces it), the main menu for a header-nav type, and the
// controls at the end (parts.ts). Below md the menu is hidden and `Open navigation` opens the
// same menu in a sheet, which closes when an entry is chosen.
defineProps<{ nav: readonly NavEntry[] }>()

const open = ref(false)
</script>

<template>
  <header class="header">
    <RouterLink class="header__brand" to="/">{{ DISPLAY_NAME }}</RouterLink>
    <!-- @nosidenav-start -->
    <nav class="header__nav" :aria-label="$t('nav.label')">
      <AppMenu :nav="nav" />
    </nav>
    <!-- @nosidenav-end -->
    <div class="header__controls">
      <component :is="control" v-for="(control, index) in HEADER_CONTROLS" :key="index" />
      <BaseButton
        class="header__menu-button"
        variant="ghost"
        size="icon"
        :aria-label="$t('nav.open')"
        aria-haspopup="dialog"
        :aria-expanded="open ? 'true' : 'false'"
        @click="open = true"
      >
        <BaseIcon name="menu" />
      </BaseButton>
    </div>
    <BaseSheet v-model:open="open" :title="$t('nav.sheet')">
      <AppMenu :nav="nav" @navigate="open = false" />
    </BaseSheet>
  </header>
</template>

<style lang="scss" src="./app-header.scss"></style>
