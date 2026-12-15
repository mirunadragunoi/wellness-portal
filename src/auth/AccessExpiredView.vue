<template>
  <div class="expired">
    <div class="expired__card" role="alert">
      <Icon icon="lucide:lock-keyhole" class="expired__icon" aria-hidden="true" />
      <h1 class="expired__title">{{ t('app.expired.title') }}</h1>
      <p class="expired__text">{{ t(storePurchase ? 'app.expired.text_store' : 'app.expired.text', { brand: brandName }) }}</p>
      <!-- Abonare DOAR prin Apple / Google (features.storePurchase, etapa 2). Niciodată un link
           spre landing-urile de plată DCB (App Store 3.1.1 / Google Play Payments). -->
      <button v-if="storePurchase" type="button" class="expired__btn expired__btn--primary" @click="subscribe">
        {{ t('app.expired.subscribe') }}
      </button>
      <button
        type="button"
        class="expired__btn"
        :class="{ 'expired__btn--primary': !storePurchase }"
        @click="enterNewCode"
      >
        {{ t('app.expired.new_code') }}
      </button>
      <button type="button" class="expired__btn" :disabled="checking" @click="retry">{{ t('app.expired.retry') }}</button>
      <p v-if="offline" class="expired__hint" role="status">{{ t('app.errors.network') }}</p>
      <RouterLink to="/contact" class="expired__link">{{ t('app.expired.contact') }}</RouterLink>
    </div>
  </div>
</template>

<script setup>
// View PARTAJAT, înregistrat în router doar când VITE_PLATFORM=app.
// Textele (app.expired.*) vin din platform/locales, încărcate doar pe app.
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getBrandConfig } from '@/config/brand'
import { native } from '@/config/platform'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()
const brandName = getBrandConfig().portalName
const storePurchase = !!native()?.features?.storePurchase

function subscribe() {
  // Etapa 2: plata prin Google Play Billing / StoreKit.
  console.warn('[app] storePurchase activ, dar fluxul de abonare din store nu e implementat încă')
}

function enterNewCode() {
  auth.logout()
  router.replace({ name: 'login' })
}

const checking = ref(false)
const offline = ref(false)

/**
 * mobile-v1: „Reîncearcă” verifică accesul pe server (GET /me; cu tokenul de acces expirat,
 * refresh-ul cu refresh token-ul PĂSTRAT la ACCESS_EXPIRED). Abonamentul reînnoit → userul
 * intră înapoi fără cod. Sesiune pierdută → login. Legacy: ca înainte, înapoi la home.
 */
async function retry() {
  const rvdAuth = native()?.auth
  if (rvdAuth?.mode !== 'mobile-v1') return router.replace({ name: 'home' })
  checking.value = true
  offline.value = false
  try {
    const r = await rvdAuth.checkAccess()
    if (r === 'active') router.replace({ name: 'home' })
    else if (r === 'logged_out') router.replace({ name: 'login', query: { reason: 'session_revoked' } })
    else if (r === 'offline') offline.value = true
  } finally {
    checking.value = false
  }
}
</script>

<style scoped>
.expired { min-height: var(--app-min-height, 100vh); display: flex; align-items: center; justify-content: center; padding: 32px 24px; background: var(--bg-base); box-sizing: border-box; }
.expired__card { width: 100%; max-width: 420px; text-align: center; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 40px 28px; display: flex; flex-direction: column; gap: 14px; }
.expired__icon { font-size: 44px; color: var(--violet, var(--brand-primary)); margin: 0 auto 4px; }
.expired__title { font-family: var(--font-display); font-size: 28px; font-weight: 400; color: var(--text-primary); }
.expired__text { font-size: 15px; line-height: 1.6; color: var(--text-secondary); margin-bottom: 10px; }
.expired__btn { width: 100%; min-height: 50px; border-radius: 100px; border: 1px solid var(--border-default); background: transparent; color: var(--text-primary); font-family: var(--font-body); font-size: 15px; cursor: pointer; }
.expired__btn--primary { border: none; background: var(--brand-primary); color: var(--brand-on-primary, #fff); }
.expired__link { font-size: 14px; color: var(--text-muted); margin-top: 6px; }
.expired__btn:disabled { opacity: 0.5; cursor: wait; }
.expired__hint { font-size: 14px; color: var(--text-muted); }
</style>
