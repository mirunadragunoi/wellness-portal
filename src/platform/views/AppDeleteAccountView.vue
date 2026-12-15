<template>
  <div class="del">
    <div class="del__card">
      <h1 class="del__title">{{ t('app.delete.title') }}</h1>

      <p v-if="loading" class="del__text">{{ t('common.loading') }}</p>

      <!-- Cerere în curs: anulabilă 24 h (D14) -->
      <template v-else-if="pending">
        <p class="del__text">{{ t('app.delete.pending', { date: fmt(pending.completes_by) }) }}</p>
        <p v-if="pending.cancelable" class="del__text">{{ t('app.delete.cancel_until', { date: fmt(pending.cancelable_until) }) }}</p>
        <p v-else class="del__text">{{ t('app.delete.not_cancelable') }}</p>
        <SubscriptionNote :note="pending.subscription_note || note" :manage-url="manageUrl" />
        <button v-if="pending.cancelable" type="button" class="del__btn del__btn--primary" :disabled="busy" @click="cancel">
          {{ t('app.delete.cancel') }}
        </button>
      </template>

      <!-- Cererea nouă -->
      <template v-else>
        <p class="del__text">{{ t('app.delete.intro', { brand: brandName }) }}</p>
        <ul class="del__list">
          <li>{{ t('app.delete.what_deleted') }}</li>
          <li>{{ t('app.delete.what_kept') }}</li>
          <li>{{ t('app.delete.window') }}</li>
        </ul>
        <!-- D5: ștergerea contului NU oprește abonamentul; spunem clar și cum se dezabonează. -->
        <SubscriptionNote :note="note" :manage-url="manageUrl" />

        <label class="del__label" for="del-reason">{{ t('app.delete.reason_label') }}</label>
        <select id="del-reason" v-model="reason" class="del__select">
          <option value="">{{ t('app.delete.reason_none') }}</option>
          <option v-for="r in reasons" :key="r" :value="r">{{ t(`app.delete.reasons.${r}`) }}</option>
        </select>

        <label class="del__confirm">
          <input v-model="confirmed" type="checkbox" />
          <span>{{ t('app.delete.confirm') }}</span>
        </label>
        <button type="button" class="del__btn del__btn--danger" :disabled="!confirmed || busy" @click="submit">
          {{ t('app.delete.button') }}
        </button>
      </template>

      <p v-if="error" class="del__error" role="alert">{{ error }}</p>
      <RouterLink :to="{ name: 'profile' }" class="del__back">{{ t('app.delete.back') }}</RouterLink>
    </div>
  </div>
</template>

<script setup>
// Doar pe app, api.mode = mobile-v1 (POST /mobile/v1/me/delete, /me/delete/cancel).
// D5: se șterge doar contul de aplicație (profil, preferințe); abonamentul NU se oprește.
// D13: istoricul de utilizare se păstrează pseudonimizat. D14: 24 h de anulare, ≤ 7 zile.
import { computed, defineComponent, h, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { getBrandConfig } from '@/config/brand'
import { native } from '@/config/platform'

const { t, locale } = useI18n()
const brandName = getBrandConfig().portalName
const account = native()?.account
const reasons = account?.reasons || []

const loading = ref(true)
const busy = ref(false)
const error = ref('')
const pending = ref(null)
const access = ref(null)
const reason = ref('')
const confirmed = ref(false)

/** Înainte de cerere: din /me (sursa accesului). După: `subscription_note` din răspuns. */
const note = computed(() => {
  const a = access.value
  if (!a?.active) return 'none'
  return { dcb: 'dcb_active', apple: 'apple_active', google: 'google_active' }[a.source] || 'none'
})
const manageUrl = computed(() => access.value?.manage_url || null)

const fmt = iso => {
  try {
    return new Date(iso).toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

/** Instrucțiunile de dezabonare: DCB → pagina Unsubscribe a pieței; store → setările Apple / Google. */
const SubscriptionNote = defineComponent({
  props: { note: String, manageUrl: String },
  setup(props) {
    return () => {
      if (!props.note || props.note === 'none') return h('p', { class: 'del__note' }, t('app.delete.sub_none'))
      if (props.note === 'dcb_active') {
        return h('p', { class: 'del__note' }, [
          t('app.delete.sub_dcb') + ' ',
          h(RouterLink, { to: { name: 'legal-unsubscribe' }, class: 'del__link' }, () => t('app.delete.sub_dcb_link'))
        ])
      }
      const store = props.note === 'apple_active' ? 'App Store' : 'Google Play'
      return h('p', { class: 'del__note' }, [
        t('app.delete.sub_store', { store }) + ' ',
        props.manageUrl ? h('a', { href: props.manageUrl, class: 'del__link' }, t('app.delete.sub_store_link', { store })) : null
      ])
    }
  }
})

// Starea ștergerii vine din `deletion` al GET /me (un singur /me: accesul + cererea în curs).
// Fără rețea: ultima stare cunoscută (pendingDeletion cade singur pe ea).
onMounted(async () => {
  try {
    const me = await native()?.auth?.me()
    access.value = me?.access || null
    pending.value = await account?.pendingDeletion({ fresh: false })
  } catch {
    /* fără /me: nota rămâne generică */
    pending.value = await account?.pendingDeletion({ fresh: false }).catch(() => null)
  } finally {
    loading.value = false
  }
})

function errorText(e) {
  if (e?.kind === 'network') return t('app.errors.network')
  if (e?.kind === 'deletion_not_cancelable') return t('app.delete.not_cancelable')
  return t('app.errors.unknown')
}

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await account.delete(reason.value || null)
    // Răspunsul e doar afișare temporară; /me confirmă starea (cancelable_until, completes_by).
    pending.value = await account.pendingDeletion()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    busy.value = false
  }
}

async function cancel() {
  error.value = ''
  busy.value = true
  try {
    await account.cancelDeletion()
    pending.value = null
    confirmed.value = false
  } catch (e) {
    error.value = errorText(e)
    pending.value = await account.pendingDeletion().catch(() => pending.value)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.del { min-height: var(--app-min-height, 100vh); display: flex; justify-content: center; padding: calc(var(--navbar-height, 0px) + 24px) 20px calc(var(--bottom-bar-height, 64px) + 40px); background: var(--bg-base); box-sizing: border-box; }
.del__card { width: 100%; max-width: 460px; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 28px 22px; display: flex; flex-direction: column; gap: 12px; }
.del__title { font-family: var(--font-display); font-size: 26px; font-weight: 400; color: var(--text-primary); }
.del__text, .del__list { font-size: 15px; line-height: 1.6; color: var(--text-secondary); }
.del__list { padding-inline-start: 20px; display: flex; flex-direction: column; gap: 6px; }
.del__note { font-size: 14px; line-height: 1.6; color: var(--text-primary); background: var(--bg-base); border: 1px solid var(--border-default); border-radius: var(--radius); padding: 12px 14px; }
.del__link { color: var(--brand-primary); text-decoration: underline; }
.del__label { font-size: 14px; color: var(--text-primary); margin-top: 6px; }
.del__select { min-height: 46px; border-radius: var(--radius); border: 1px solid var(--border-default); background: var(--bg-base); color: var(--text-primary); padding: 0 12px; font-size: 15px; }
.del__confirm { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; color: var(--text-primary); }
.del__confirm input { margin-top: 3px; }
.del__btn { width: 100%; min-height: 50px; border-radius: 100px; border: 1px solid var(--border-default); background: transparent; color: var(--text-primary); font-size: 15px; cursor: pointer; }
.del__btn:disabled { opacity: 0.5; cursor: not-allowed; }
.del__btn--primary { border: none; background: var(--brand-primary); color: var(--brand-on-primary, #fff); }
.del__btn--danger { border: none; background: #dc2626; color: #fff; }
.del__error { font-size: 14px; color: #dc2626; }
.del__back { text-align: center; font-size: 14px; color: var(--text-muted); margin-top: 4px; }
</style>
