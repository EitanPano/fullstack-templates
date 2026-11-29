<script setup lang="ts">
import { DropdownMenuLabel, DropdownMenuRadioGroup } from 'reka-ui'

import { useUniqueId } from '../../composables/use-unique-id'

// A group of radio items in a dropdown-menu, named by its visible `label` (already translated).
// `v-model` is the checked item's value; the items are dropdown-menu-radio-item in the slot.
defineProps<{ label: string }>()
const model = defineModel<string>({ required: true })
const id = useUniqueId('menu-group')

function choose(value: unknown): void {
  if (typeof value === 'string') model.value = value
}
</script>

<template>
  <DropdownMenuRadioGroup
    class="dropdown-menu__group"
    :model-value="model"
    :aria-labelledby="id"
    @update:model-value="choose"
  >
    <DropdownMenuLabel :id="id" class="dropdown-menu__label">{{ label }}</DropdownMenuLabel>
    <slot />
  </DropdownMenuRadioGroup>
</template>
