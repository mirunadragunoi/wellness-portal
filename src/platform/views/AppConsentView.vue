<template>
  <div class="consent">
    <div class="consent__card" role="dialog" aria-labelledby="consent-title">
      <h1 id="consent-title" class="consent__title">{{ t('app.consent.title', { brand: brandName }) }}</h1>
      <p class="consent__text">{{ t('app.consent.text') }}</p>
      <!-- Cele două opțiuni au aceeași greutate vizuală (fără „dark pattern”). -->
      <button type="button" class="consent__btn" @click="choose('granted')">{{ t('app.consent.accept') }}</button>
      <button type="button" class="consent__btn" @click="choose('denied')">{{ t('app.consent.decline') }}</button>
      <p class="consent__note">{{ t('app.consent.note') }}</p>
    </div>
  </div>
</template>

<script setup>
// Doar pe app. Arătat o singură dată (consimțământ `unknown`), dacă brandul are features.analytics.
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { getBrandConfig } from '@/config/brand'
import { native } from '@/config/platform'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const brandName = getBrandConfig().portalName

async function choose(c) {
  await native()?.analytics.setConsent(c)
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
  router.replace(redirect)
}
</script>

<style scoped>
.consent { min-height: var(--app-min-height, 100vh); display: flex; align-items: center; justify-content: center; padding: 32px 24px; background: var(--bg-base); box-sizing: border-box; }
.consent__card { width: 100%; max-width: 420px; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 36px 26px; display: flex; flex-direction: column; gap: 14px; }
.consent__title { font-family: var(--font-display); font-size: 26px; font-weight: 400; color: var(--text-primary); margin: 0; }
.consent__text { font-size: 15px; line-height: 1.6; color: var(--text-secondary); margin-bottom: 8px; }
.consent__btn { min-height: 50px; border-radius: 100px; border: 1px solid var(--border-default); background: transparent; color: var(--text-primary); font-family: var(--font-body); font-size: 15px; cursor: pointer; }
.consent__note { font-size: 13px; color: var(--text-muted); text-align: center; }
</style>
