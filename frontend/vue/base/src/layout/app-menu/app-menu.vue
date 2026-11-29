<script setup lang="ts">
import { computed, inject, ref } from 'vue'

import type { NavEntry } from '@/models/nav/interface'
import { ROLES_KEY } from '@/shared/directives/roles'

// The main menu: one link per entry of the nav table (`app/nav.ts`, passed in by the layout,
// because layout/ never imports app/). An entry with `roles` shows only to an account holding one
// of them. The router marks the current entry with aria-current="page". The container (the
// header's or the side nav's <nav>, or the phone sheet) owns the landmark; `navigate` fires when
// an entry is chosen, so a sheet can close.
const props = defineProps<{ nav: readonly NavEntry[] }>()
const emit = defineEmits<{ navigate: [] }>()

const roles = inject(ROLES_KEY, ref<readonly string[]>([]))
const entries = computed(() =>
  props.nav.filter(
    (entry) => !entry.roles || entry.roles.some((role) => roles.value.includes(role)),
  ),
)
</script>

<template>
  <ul class="menu">
    <li v-for="entry in entries" :key="entry.path">
      <RouterLink class="menu__link" :to="entry.path" @click="emit('navigate')">
        {{ $t(entry.labelKey) }}
      </RouterLink>
    </li>
  </ul>
</template>

<style lang="scss" src="./app-menu.scss"></style>
