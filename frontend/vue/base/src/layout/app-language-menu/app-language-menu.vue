<script setup lang="ts">
import { computed } from 'vue'

import BaseIcon from '@/shared/components/base-icon/base-icon.vue'
import DropdownMenu from '@/shared/components/dropdown-menu/dropdown-menu.vue'
import DropdownMenuRadioGroup from '@/shared/components/dropdown-menu/dropdown-menu-radio-group.vue'
import DropdownMenuRadioItem from '@/shared/components/dropdown-menu/dropdown-menu-radio-item.vue'
import { useLanguageStore } from '@/store/language.store'

// The language control, in two forms from one file: standalone (a `Language` button opening a
// menu of the languages, in the header without auth) and, with `items`, the same radio group
// inside another menu (the user menu). Each language is named in itself, marked with its `lang`.
// A table that cannot be loaded leaves the language as it was.
withDefaults(defineProps<{ items?: boolean }>(), { items: false })

const language = useLanguageStore()
const choice = computed({
  get: (): string => language.code,
  set: (value: string) => {
    void language.setLang(value)
  },
})
</script>

<template>
  <DropdownMenuRadioGroup v-if="items" v-model="choice" :label="$t('language.label')">
    <DropdownMenuRadioItem v-for="entry in language.languages" :key="entry.code" :value="entry.code">
      <span :lang="entry.code">{{ $t(`language.name.${entry.code}`) }}</span>
    </DropdownMenuRadioItem>
  </DropdownMenuRadioGroup>
  <DropdownMenu v-else class="language-menu" :label="$t('language.label')">
    <template #trigger>
      <BaseIcon name="languages" />
    </template>
    <DropdownMenuRadioGroup v-model="choice" :label="$t('language.label')">
      <DropdownMenuRadioItem
        v-for="entry in language.languages"
        :key="entry.code"
        :value="entry.code"
      >
        <span :lang="entry.code">{{ $t(`language.name.${entry.code}`) }}</span>
      </DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  </DropdownMenu>
</template>
