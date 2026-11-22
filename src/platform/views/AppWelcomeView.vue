<template>
  <div class="welcome">
    <div class="welcome__brand">
      <h1 class="welcome__name">{{ brandName }}</h1>
      <p class="welcome__tagline">{{ t('app.welcome.tagline') }}</p>
    </div>

    <div class="welcome__actions">
      <RouterLink :to="{ name: 'login' }" class="welcome__btn welcome__btn--primary">
        {{ t('app.welcome.have_code') }}
      </RouterLink>
      <!-- Abonarea prin Apple / Google: ascunsă până la etapa 2 (features.storePurchase).
           Niciodată un link spre landing-urile de plată DCB. -->
      <button v-if="storePurchase" type="button" class="welcome__btn" @click="subscribe">
        {{ t('app.welcome.subscribe') }}
      </button>
    </div>

    <div class="welcome__footer">
      <label class="welcome__lang">
        <span>{{ t('app.welcome.language') }}</span>
        <select :value="locale" @change="setLocale($event.target.value)">
          <option v-for="l in availableLocales" :key="l.code" :value="l.code">{{ l.label }}</option>
        </select>
      </label>
      <nav class="welcome__legal">
        <RouterLink to="/privacy">{{ t('app.welcome.privacy') }}</RouterLink>
        <RouterLink to="/terms">{{ t('app.welcome.terms') }}</RouterLink>
      </nav>
    </div>
  </div>
</template>

<script setup>
// Doar pe app (rutat numai când VITE_PLATFORM=app). Ecranul de start: cele două intrări
// din decizia #1 (varianta c). „Abonează-te” e în spatele flag-ului storePurchase.
import { useI18n } from 'vue-i18n'
import { getBrandConfig } from '@/config/brand'
import { availableLocales, setLocale } from '@/i18n'
import { native } from '@/config/platform'

const { t, locale } = useI18n()
const brandName = getBrandConfig().portalName
const storePurchase = !!native()?.features?.storePurchase

function subscribe() {
  // Etapa 2: plata prin Google Play Billing / StoreKit (docs/plan/implementation-plan.md).
  console.warn('[app] storePurchase activ, dar fluxul de abonare din store nu e implementat încă')
}
</script>

<style scoped>
.welcome { min-height: var(--app-min-height, 100vh); display: flex; flex-direction: column; justify-content: space-between; gap: 32px; padding: 72px 24px 32px; background: var(--bg-base); box-sizing: border-box; }
.welcome__brand { text-align: center; margin-top: 12vh; }
.welcome__name { font-family: var(--font-display); font-size: 40px; font-weight: 400; color: var(--text-primary); margin: 0; }
.welcome__tagline { margin-top: 12px; font-size: 16px; line-height: 1.6; color: var(--text-secondary); }
.welcome__actions { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 420px; margin: 0 auto; }
.welcome__btn { display: flex; align-items: center; justify-content: center; min-height: 52px; border-radius: 100px; border: 1px solid var(--border-default); background: transparent; color: var(--text-primary); font-family: var(--font-body); font-size: 16px; text-decoration: none; cursor: pointer; }
.welcome__btn--primary { border: none; background: var(--brand-primary); color: var(--brand-on-primary, #fff); }
.welcome__footer { display: flex; flex-direction: column; align-items: center; gap: 14px; font-size: 14px; color: var(--text-muted); }
.welcome__lang { display: flex; align-items: center; gap: 10px; }
.welcome__lang select { background: var(--bg-surface); color: var(--text-primary); border: 1px solid var(--border-subtle); border-radius: 10px; padding: 8px 10px; font: inherit; }
.welcome__legal { display: flex; gap: 18px; }
.welcome__legal a { color: var(--text-muted); }
</style>
