<script setup lang="ts">
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'

import BaseButton from '../base-button/base-button.vue'
import BaseIcon from '../base-icon/base-icon.vue'

// A panel that slides in from the inline start, on the Reka Dialog: role=dialog named by its
// visible `title` (already translated), a focus trap, Escape and a click on the backdrop to close,
// and focus handed back to the control that opened it. `v-model:open` shows it; the default slot
// is the body. The control that opens it is the caller's.
defineProps<{ title: string }>()
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="sheet__backdrop" />
      <DialogContent class="sheet" :aria-describedby="undefined">
        <div class="sheet__header">
          <DialogTitle class="sheet__title">{{ title }}</DialogTitle>
          <DialogClose as-child>
            <BaseButton variant="ghost" size="icon" :aria-label="$t('modal.close')">
              <BaseIcon name="close" />
            </BaseButton>
          </DialogClose>
        </div>
        <div class="sheet__body"><slot /></div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style lang="scss" src="./base-sheet.scss"></style>
