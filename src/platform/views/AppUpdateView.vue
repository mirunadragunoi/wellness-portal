<template>
  <div class="status">
    <div class="status__card" role="alert">
      <Icon :icon="maintenance ? 'lucide:wrench' : 'lucide:download'" class="status__icon" aria-hidden="true" />
      <h1 class="status__title">{{ t(maintenance ? 'app.maintenance.title' : 'app.update.title') }}</h1>
      <p class="status__text">{{ t(maintenance ? 'app.maintenance.text' : 'app.update.text', { brand: brandName }) }}</p>
      <button v-if="!maintenance" type="button" class="status__btn status__btn--primary" @click="openStore">
        {{ t('app.update.button') }}
      </button>
      <button v-else type="button" class="status__btn status__btn--primary" @click="retry">
        {{ t('app.expired.retry') }}
      </button>
    </div>
  </div>
</template>

<script setup>
// Doar pe app (api.mode = mobile-v1). `app-update`: GET /mobile/v1/config sau orice endpoint a
// răspuns 426 UPGRADE_REQUIRED → userul nu poate trece mai departe. `app-maintenance`: 503 MAINTENANCE.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { getBrandConfig } from '@/config/brand'
import { native } from '@/config/platform'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const brandName = getBrandConfig().portalName
const maintenance = computed(() => route.name === 'app-maintenance')

function storeUrl() {
  const rvd = native()
  const fromConfig = rvd?.remote?.current?.update_url
  if (fromConfig) return fromConfig
  const appId = rvd?.config?.appId
  return rvd?.platform?.name === 'ios'
    ? 'https://apps.apple.com/'
    : `https://play.google.com/store/apps/details?id=${encodeURIComponent(appId || '')}`
}

function openStore() {
  // Navigarea spre un host extern deschide aplicația store-ului / browserul (Capacitor).
  window.location.href = storeUrl()
}

async function retry() {
  try {
    await native()?.remote?.load()
    router.replace({ name: 'home' })
  } catch {
    /* rămâne pe ecran */
  }
}
</script>

<style scoped>
.status { min-height: var(--app-min-height, 100vh); display: flex; align-items: center; justify-content: center; padding: 32px 24px; background: var(--bg-base); box-sizing: border-box; }
.status__card { width: 100%; max-width: 420px; text-align: center; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 40px 28px; display: flex; flex-direction: column; gap: 14px; }
.status__icon { font-size: 44px; color: var(--violet, var(--brand-primary)); margin: 0 auto 4px; }
.status__title { font-family: var(--font-display); font-size: 28px; font-weight: 400; color: var(--text-primary); }
.status__text { font-size: 15px; line-height: 1.6; color: var(--text-secondary); margin-bottom: 10px; }
.status__btn { width: 100%; min-height: 50px; border-radius: 100px; border: 1px solid var(--border-default); background: transparent; color: var(--text-primary); font-family: var(--font-body); font-size: 15px; cursor: pointer; }
.status__btn--primary { border: none; background: var(--brand-primary); color: var(--brand-on-primary, #fff); }
</style>
