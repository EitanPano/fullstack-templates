<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { LOGIN_PATH, SIGNUP_PATH } from '@/core/config/constants'
import BaseIcon from '@/shared/components/base-icon/base-icon.vue'
import DropdownMenu from '@/shared/components/dropdown-menu/dropdown-menu.vue'
import DropdownMenuItem from '@/shared/components/dropdown-menu/dropdown-menu-item.vue'
import DropdownMenuLabel from '@/shared/components/dropdown-menu/dropdown-menu-label.vue'
import DropdownMenuSeparator from '@/shared/components/dropdown-menu/dropdown-menu-separator.vue'
import { useAuthStore } from '@/store/auth.store'

import AppThemeMenu from '../app-theme-menu/app-theme-menu.vue'
import { PARTS } from './parts'

// The one account control of the header, with the server's auth. Signed out: Login, Signup, then
// the theme and language groups. Signed in: the email as a label, Settings when a `settingsTo`
// route is passed (the template passes none), the theme and language groups, Logout. The trigger
// is named `Account menu`, and signed in `Account menu, <initials>`, so the visible initials sit
// inside the name (WCAG 2.5.3).
withDefaults(defineProps<{ settingsTo?: string }>(), { settingsTo: undefined })

const auth = useAuthStore()
const { user, isLoggedIn } = storeToRefs(auth)
const router = useRouter()
const { t } = useI18n()

const initials = computed(() => (user.value?.email ?? '').slice(0, 2).toUpperCase())
const label = computed(() =>
  isLoggedIn.value
    ? t('auth.menu.labelSignedIn', { initials: initials.value })
    : t('auth.menu.label'),
)

async function logout(): Promise<void> {
  if (await auth.logout()) await router.push('/')
}
</script>

<template>
  <DropdownMenu class="user-menu" :label="label">
    <template #trigger>
      <span v-if="isLoggedIn" class="user-menu__initials" aria-hidden="true">{{ initials }}</span>
      <BaseIcon v-else name="user" />
    </template>
    <template v-if="isLoggedIn">
      <DropdownMenuLabel>{{ user?.email }}</DropdownMenuLabel>
      <DropdownMenuItem v-if="settingsTo" :to="settingsTo">{{
        $t('auth.menu.settings')
      }}</DropdownMenuItem>
    </template>
    <template v-else>
      <DropdownMenuItem :to="LOGIN_PATH">{{ $t('auth.menu.login') }}</DropdownMenuItem>
      <DropdownMenuItem :to="SIGNUP_PATH">{{ $t('auth.menu.signup') }}</DropdownMenuItem>
    </template>
    <DropdownMenuSeparator />
    <AppThemeMenu items />
    <template v-if="PARTS.language">
      <DropdownMenuSeparator />
      <component :is="PARTS.language" items />
    </template>
    <template v-if="isLoggedIn">
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="logout">{{ $t('auth.menu.logout') }}</DropdownMenuItem>
    </template>
  </DropdownMenu>
</template>

<style lang="scss" src="./app-user-menu.scss"></style>
