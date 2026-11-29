<script setup lang="ts">
import { DropdownMenuItemIndicator, DropdownMenuRadioItem } from 'reka-ui'

import BaseIcon from '../base-icon/base-icon.vue'

// One choice of a dropdown-menu-radio-group: role=menuitemradio, checked when the group's value
// is `value`. The label is the default slot, already translated.
defineProps<{ value: string }>()
</script>

<template>
  <DropdownMenuRadioItem class="dropdown-menu__item dropdown-menu__item--radio" :value="value">
    <span class="dropdown-menu__indicator">
      <DropdownMenuItemIndicator>
        <BaseIcon name="check" />
      </DropdownMenuItemIndicator>
    </span>
    <slot />
  </DropdownMenuRadioItem>
</template>
