<template>
  <div v-if="account || storePurchase" class="app-links">
    <RouterLink v-if="storePurchase" :to="{ name: 'app-access-code' }" class="app-links__row">{{ t('app.code.title') }}</RouterLink>
    <RouterLink v-if="account" :to="{ name: 'app-delete-account' }" class="app-links__row">{{ t('app.delete.title') }}</RouterLink>
  </div>
</template>

<script setup>
// Doar pe app (încărcat asincron din ProfileView când IS_APP): codul de acces (D11, doar cu
// features.storePurchase) și ștergerea contului (doar pe API-ul mobil, RvdMobile.account).
import { useI18n } from 'vue-i18n'
import { native } from '@/config/platform'

const { t } = useI18n()
const account = !!native()?.account
const storePurchase = !!native()?.features?.storePurchase
</script>

<style scoped>
.app-links { display: flex; flex-direction: column; margin-bottom: 16px; }
.app-links__row { display: flex; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border-subtle); font-size: 15px; font-weight: 500; color: var(--text-primary); text-decoration: none; }
.app-links__row:last-child { border-bottom: none; }
</style>
