<script setup lang="ts">
import { DropdownMenuLabel } from 'reka-ui'

// A line of text in a dropdown-menu that is not an item (an account's email); the default slot.
</script>

<template>
  <DropdownMenuLabel class="dropdown-menu__label">
    <slot />
  </DropdownMenuLabel>
</template>
