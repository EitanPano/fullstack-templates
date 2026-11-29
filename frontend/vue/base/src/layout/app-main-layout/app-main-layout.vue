<script setup lang="ts">
import { useTemplateRef } from 'vue'

import type { NavEntry } from '@/models/nav/interface'
import { useThemeStore } from '@/store/theme.store'

import AppHeader from '../app-header/app-header.vue'
import AppToastHost from '../app-toast-host/app-toast-host.vue'
import { PARTS } from './parts'

// The frame of every feature route, in DOM order: the skip link, the header, the side nav of an
// `app` or `admin` type (parts.ts), the one `main` and the toast list; no footer (a product adds
// layout/app-footer/ by need). `nav` is the table of app/nav.ts, passed by app/routes.ts. `main`
// has no width and no padding: a page wraps its content in PageContainer, and a full-bleed page
// leaves it out. The first frontend task restyles or replaces this frame (AGENTS.md, "The shell").
defineProps<{ nav: readonly NavEntry[] }>()

const main = useTemplateRef<HTMLElement>('main')
// The theme store follows the OS while the choice is system, and only while it exists: the layout
// owns it, whatever theme control the header holds.
useThemeStore()

// A plain anchor would put #main in the URL and the router would navigate to it; this focuses
// the target, which the browser then scrolls to.
function skipToMain(): void {
  main.value?.focus()
}
</script>

<template>
  <div class="shell">
    <a class="skip-link" href="#main" @click.prevent="skipToMain">{{ $t('app.skipToContent') }}</a>
    <AppHeader :nav="nav" />
    <div class="shell__body">
      <component :is="PARTS.sideNav" v-if="PARTS.sideNav" :nav="nav" />
      <main id="main" ref="main" class="main" tabindex="-1">
        <RouterView />
      </main>
    </div>
    <AppToastHost />
  </div>
</template>
