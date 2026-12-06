<template>
  <div class="load-error" role="status" aria-live="polite">
    <template v-if="loading">
      <span class="load-error__spinner" aria-hidden="true" />
      <p class="load-error__text">{{ t('common.loading') }}</p>
    </template>
    <template v-else>
      <Icon :icon="online ? 'lucide:cloud-off' : 'lucide:wifi-off'" class="app-icon app-icon--2xl app-icon--muted" />
      <h2 class="load-error__title">{{ t(online ? 'app.offline.error_title' : 'app.offline.title') }}</h2>
      <p class="load-error__text">{{ t(online ? 'app.offline.error_text' : 'app.offline.text') }}</p>
      <button type="button" class="load-error__btn" @click="retry">{{ t('app.offline.retry') }}</button>
    </template>
  </div>
</template>

<script setup>
// Doar pe app (încărcat asincron când IS_APP). Arătat în locul stării goale („No sessions found”)
// când conținutul nu s-a putut încărca: fără rețea → „Nu ești conectat la internet”; cu rețea, dar
// cu eroare de la server → „Nu am putut încărca”. Reîncercare manuală și automată la revenirea rețelei.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { native } from '@/config/platform'

const props = defineProps({
  /** Încărcarea în curs (din store). */
  loading: { type: Boolean, default: false },
  /** Reîncarcă (ex. productsStore.fetchProducts); poate arunca. */
  reload: { type: Function, required: true }
})

const { t } = useI18n()
const online = ref(true)
let listener = null

async function refreshStatus() {
  try {
    const s = await native()?.network?.status()
    if (s) online.value = !!s.connected
  } catch {
    /* fără plugin: presupunem online */
  }
}

async function retry() {
  await refreshStatus()
  try {
    await props.reload()
  } catch {
    /* rămâne ecranul; statusul rețelei e deja actualizat */
  }
}

onMounted(async () => {
  await refreshStatus()
  listener = await native()?.network?.onChange(connected => {
    online.value = connected
    if (connected && !props.loading) retry()
  })
})

onBeforeUnmount(() => listener?.remove?.())
</script>

<style scoped>
.load-error { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 56px 24px; text-align: center; }
.load-error__title { font-family: var(--font-display); font-size: 22px; font-weight: 400; color: var(--text-primary); margin: 4px 0 0; }
.load-error__text { color: var(--text-secondary); font-size: 15px; line-height: 1.6; max-width: 360px; margin: 0; }
.load-error__btn { margin-top: 8px; min-height: 48px; padding: 0 28px; border-radius: 100px; border: none; background: var(--brand-primary); color: var(--brand-on-primary, #fff); font-family: var(--font-body); font-size: 15px; cursor: pointer; }
.load-error__spinner { width: 32px; height: 32px; border-radius: 50%; border: 3px solid var(--border-subtle); border-top-color: var(--text-secondary); animation: load-error-spin 0.7s linear infinite; }
@keyframes load-error-spin { to { transform: rotate(360deg); } }
</style>
