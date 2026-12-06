<template>
  <div class="code">
    <div class="code__card">
      <h1 class="code__title">{{ t('app.code.title') }}</h1>
      <p class="code__text">{{ t('app.code.text', { brand: brandName, site: siteHost }) }}</p>
      <p class="code__value" dir="ltr" aria-live="polite">{{ code || '—' }}</p>
      <button type="button" class="code__btn" :disabled="!code" @click="copy">
        {{ copied ? t('app.code.copied') : t('app.code.copy') }}
      </button>
      <p class="code__note">{{ t('app.code.note') }}</p>
      <RouterLink :to="{ name: 'profile' }" class="code__back">{{ t('app.delete.back') }}</RouterLink>
    </div>
  </div>
</template>

<script setup>
// Doar pe app, în spatele flag-ului features.storePurchase (azi `false`, ruta redirecționează).
// D11: codul de acces primit la o cumpărare din store e valabil peste tot, inclusiv pe portalul web
// (www.<brand>.com, D12). Ecranul îl afișează ca userul să-l poată folosi și pe web.
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { getBrandConfig } from '@/config/brand'

const { t } = useI18n()
const auth = useAuthStore()
const brandName = getBrandConfig().portalName
const siteHost = `www.${brandName.toLowerCase()}.com`
const code = auth.accessCode || ''
const copied = ref(false)

async function copy() {
  try {
    await navigator.clipboard.writeText(code)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    /* clipboard indisponibil: codul rămâne vizibil */
  }
}
</script>

<style scoped>
.code { min-height: var(--app-min-height, 100vh); display: flex; align-items: center; justify-content: center; padding: 32px 20px calc(var(--bottom-bar-height, 64px) + 40px); background: var(--bg-base); box-sizing: border-box; }
.code__card { width: 100%; max-width: 420px; text-align: center; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 32px 24px; display: flex; flex-direction: column; gap: 14px; }
.code__title { font-family: var(--font-display); font-size: 26px; font-weight: 400; color: var(--text-primary); }
.code__text, .code__note { font-size: 15px; line-height: 1.6; color: var(--text-secondary); }
.code__note { font-size: 13px; color: var(--text-muted); }
.code__value { font-size: 34px; letter-spacing: 6px; font-weight: 600; color: var(--text-primary); }
.code__btn { min-height: 50px; border-radius: 100px; border: none; background: var(--brand-primary); color: var(--brand-on-primary, #fff); font-size: 15px; cursor: pointer; }
.code__back { font-size: 14px; color: var(--text-muted); }
</style>
