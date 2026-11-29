<script setup lang="ts">
import { computed } from 'vue'

import { toTheme, type ThemeChoice } from '@/core/providers/theme'
import BaseIcon from '@/shared/components/base-icon/base-icon.vue'
import DropdownMenu from '@/shared/components/dropdown-menu/dropdown-menu.vue'
import DropdownMenuRadioGroup from '@/shared/components/dropdown-menu/dropdown-menu-radio-group.vue'
import DropdownMenuRadioItem from '@/shared/components/dropdown-menu/dropdown-menu-radio-item.vue'
import type { IconName } from '@/shared/components/icons'
import { useThemeStore } from '@/store/theme.store'

// The theme control, in two forms from one file: standalone (a `Theme` button opening a menu of
// Light, Dark and System, in the header without auth) and, with `items`, the same radio group
// inside another menu (the user menu). The trigger shows the current choice's icon.
withDefaults(defineProps<{ items?: boolean }>(), { items: false })

const CHOICES: readonly ThemeChoice[] = ['light', 'dark', 'system']
const ICON: Record<ThemeChoice, IconName> = { light: 'sun', dark: 'moon', system: 'monitor' }

const theme = useThemeStore()
const choice = computed({
  get: (): string => theme.choice,
  set: (value: string) => {
    const next = toTheme(value)
    if (next) theme.set(next)
  },
})
</script>

<template>
  <DropdownMenuRadioGroup v-if="items" v-model="choice" :label="$t('theme.label')">
    <DropdownMenuRadioItem v-for="option in CHOICES" :key="option" :value="option">
      {{ $t(`theme.${option}`) }}
    </DropdownMenuRadioItem>
  </DropdownMenuRadioGroup>
  <DropdownMenu v-else class="theme-menu" :label="$t('theme.label')">
    <template #trigger>
      <BaseIcon :name="ICON[theme.choice]" />
    </template>
    <DropdownMenuRadioGroup v-model="choice" :label="$t('theme.label')">
      <DropdownMenuRadioItem v-for="option in CHOICES" :key="option" :value="option">
        {{ $t(`theme.${option}`) }}
      </DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  </DropdownMenu>
</template>
