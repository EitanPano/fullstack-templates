<script setup lang="ts">
import { DropdownMenuContent, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui'

import BaseButton from '../base-button/base-button.vue'

// A menu behind an icon button, on the Reka DropdownMenu: role=menu, arrow keys, typeahead,
// Escape and a click outside to close, and focus handed back to the trigger. `label` names the
// trigger (already translated); the `trigger` slot is its visible content (an icon, initials),
// which the name must contain when it is text. The default slot holds the items
// (dropdown-menu-item, -label, -radio-group, -separator). Attributes (a class) land on the trigger.
defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ label: string; align?: 'start' | 'center' | 'end' }>(), {
  align: 'end',
})
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <DropdownMenuRoot v-model:open="open">
    <DropdownMenuTrigger as-child>
      <BaseButton
        v-bind="$attrs"
        class="dropdown-menu__trigger"
        variant="ghost"
        size="icon"
        :aria-label="label"
      >
        <slot name="trigger" />
      </BaseButton>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="dropdown-menu" :align="align" :side-offset="4">
        <slot />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style lang="scss" src="./dropdown-menu.scss"></style>
