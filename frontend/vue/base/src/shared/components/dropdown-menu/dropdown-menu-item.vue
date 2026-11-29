<script setup lang="ts">
import { DropdownMenuItem } from 'reka-ui'

// One item of a dropdown-menu: a router link with `to`, else an action that emits `select` (the
// menu closes either way). The label is the default slot, already translated.
withDefaults(defineProps<{ to?: string }>(), { to: undefined })
const emit = defineEmits<{ select: [] }>()
</script>

<template>
  <DropdownMenuItem v-if="to" as-child class="dropdown-menu__item">
    <RouterLink :to="to">
      <slot />
    </RouterLink>
  </DropdownMenuItem>
  <DropdownMenuItem v-else class="dropdown-menu__item" @select="emit('select')">
    <slot />
  </DropdownMenuItem>
</template>
