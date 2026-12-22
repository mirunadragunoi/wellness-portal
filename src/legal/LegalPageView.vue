<template>
  <div class="legal-view">
    <!-- Logged-in users already have AppNavbarAuth from App.vue -->
    <AppNavbarPublic v-if="!auth.isLoggedIn" />
    <main class="legal-page">
    <section class="legal-hero">
      <h1>{{ title }}</h1>
      <p class="legal-summary">{{ summary }}</p>
    </section>

    <section v-if="pageKey === 'contact'" class="legal-card legal-intro">
      <p>{{ contactIntro.provider }}</p>
      <i18n-t keypath="legal.contact_intro.faq" tag="p" scope="global">
        <template #brand>{{ contactIntro.brand }}</template>
        <template #faqLink>
          <RouterLink class="legal-intro__link" to="/faq">{{ t('legal.contact_intro.faq_link') }}</RouterLink>
        </template>
      </i18n-t>
      <p>{{ contactIntro.help }}</p>

      <p v-if="isLoading" class="contact-details contact-details--state">{{ t('common.loading') }}</p>
      <template v-else-if="errorMessage">
        <p class="contact-details contact-details--state">{{ errorMessage }}</p>
        <button class="legal-retry" type="button" @click="loadContent">{{ t('common.retry') }}</button>
      </template>
      <div v-else-if="contentHtml" class="legal-content contact-details" v-html="contentHtml" />
    </section>

    <template v-if="pageKey !== 'contact'">
    <section v-if="isLoading" class="legal-card legal-state">
      <p>{{ t('common.loading') }}</p>
    </section>

    <section v-else-if="errorMessage && pageKey !== 'unsubscribe'" class="legal-card legal-state">
      <p>{{ errorMessage }}</p>
      <button class="legal-retry" type="button" @click="loadContent">
        {{ t('common.retry') }}
      </button>
    </section>

    <section v-else-if="pageKey === 'faq' && faqItems.length" class="legal-card legal-faq">
      <article
        v-for="(item, i) in faqItems"
        :key="`${item.order}-${item.question}`"
        class="legal-faq__item"
        :class="{ 'legal-faq__item--open': openFaqs.has(i) }"
      >
        <h2 class="legal-faq__heading">
          <button
            type="button"
            class="legal-faq__q"
            :aria-expanded="openFaqs.has(i)"
            @click="toggleFaq(i)"
          >
            <span class="legal-faq__q-text">{{ item.question }}</span>
            <Icon icon="lucide:chevron-down" class="app-icon app-icon--sm legal-faq__chev" aria-hidden="true" />
          </button>
        </h2>
        <div class="legal-faq__a-wrap">
          <div class="legal-faq__a-inner">
            <div class="legal-content" v-html="item.answerHtml" />
          </div>
        </div>
      </article>
    </section>

    <template v-else-if="pageKey === 'unsubscribe'">
      <section v-if="errorMessage" class="legal-card legal-state legal-warning">
        <p>{{ errorMessage }}</p>
      </section>

      <section v-if="contentHtml" class="legal-card">
        <div class="legal-content" v-html="contentHtml" />
      </section>

      <section class="legal-card unsubscribe-card">
        <form class="unsubscribe-form" @submit.prevent="submitUnsubscribe">
          <div class="form-row">
            <label for="unsubscribe-phone">{{ t('legal.unsubscribe_form.phone') }}</label>
            <div class="phone-input" :class="{ 'phone-input--valid': isPhoneValid }">
              <span>{{ selectedPhoneCountryMeta.dialCode }}</span>
              <input
                id="unsubscribe-phone"
                :value="phoneNumber"
                inputmode="numeric"
                type="tel"
                :maxlength="selectedPhoneCountryMeta.length"
                :placeholder="selectedPhoneCountryMeta.hint"
                autocomplete="tel"
                @input="onPhoneInput"
              >
            </div>
            <p class="form-hint">
              {{ t('legal.unsubscribe_form.phone_hint', { format: selectedPhoneCountryMeta.hint }) }}
            </p>
          </div>

          <div ref="recaptchaContainer" class="recaptcha-box" />

          <p v-if="submitError" class="form-message form-message--error">{{ submitError }}</p>
          <p v-if="submitMessage" class="form-message form-message--success">{{ submitMessage }}</p>

          <button class="legal-retry" type="submit" :disabled="isSubmitting || !isPhoneValid">
            {{ isSubmitting ? t('legal.unsubscribe_form.submitting') : t('legal.unsubscribe_form.submit') }}
          </button>
        </form>
      </section>
    </template>

    <section v-else-if="contentHtml" class="legal-card">
      <div class="legal-content" v-html="contentHtml" />
    </section>

    <section v-else class="legal-card legal-state">
      <p>{{ t('legal.placeholder') }}</p>
    </section>
    </template>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { api } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { getBrandConfig, getCountryKey } from '@/config/brand'
import { fillPlaceholders } from '@/config/market'
import AppNavbarPublic from '@/components/layout/AppNavbarPublic.vue'

const route = useRoute()
const { t, locale } = useI18n()
const auth = useAuthStore()

const pageKey = computed(() => route.meta.legalKey || 'about')
const title = computed(() => t(`legal.pages.${pageKey.value}.title`))
const summary = computed(() => t(`legal.pages.${pageKey.value}.summary`))

// Static intro shown above the backend-loaded contact content. Product name
// comes from the active brand (brand.name), legal entity from brand config.
const contactIntro = computed(() => {
  const brand = t('brand.name')
  return {
    brand,
    provider: t('legal.contact_intro.provider', { company: getBrandConfig().companyName }),
    // `faq` is rendered via <i18n-t> so the FAQ link can be a real <RouterLink>.
    help: t('legal.contact_intro.help')
  }
})

const isLoading = ref(false)
const errorMessage = ref('')
const contentHtml = ref('')
const faqItems = ref([])
// FAQ accordion: set of open item indices. All closed by default.
const openFaqs = ref(new Set())

function toggleFaq(key) {
  if (openFaqs.value.has(key)) openFaqs.value.delete(key)
  else openFaqs.value.add(key)
}
const phoneNumber = ref('')
const recaptchaToken = ref('')
const recaptchaContainer = ref(null)
const recaptchaWidgetId = ref(null)
const isSubmitting = ref(false)
const submitError = ref('')
const submitMessage = ref('')

const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '6LdDBHcqAAAAADmNepiNSpPMrtRUDwY7FTRds_72'
// Portal language code → reCAPTCHA hl (ISO, unlike the portal's 'cz' / 'se').
const RECAPTCHA_HL = { en: 'en', ro: 'ro', cz: 'cs', sk: 'sk', lv: 'lv', fr: 'fr', se: 'sv', ar: 'ar' }

// `length` = expected digit count, `pattern` = prefix + length. CZ mobiles start
// with 6 or 7; the others with the prefix shown. SE mobiles are 07x without the
// trunk zero, so 9 digits starting with 7. The backend still does the
// authoritative format check on submit (error 2031 → invalid_format).
const phoneCountries = [
  { code: 'GB', label: 'United Kingdom', dialCode: '+44', hint: '7xxxxxxxxx', length: 10, pattern: /^7\d{9}$/ },
  { code: 'RO', label: 'Romania', dialCode: '+40', hint: '7xxxxxxxx', length: 9, pattern: /^7\d{8}$/ },
  { code: 'CZ', label: 'Czech Republic', dialCode: '+420', hint: '6xxxxxxxx', length: 9, pattern: /^[67]\d{8}$/ },
  { code: 'SK', label: 'Slovakia', dialCode: '+421', hint: '9xxxxxxxx', length: 9, pattern: /^9\d{8}$/ },
  { code: 'SE', label: 'Sweden', dialCode: '+46', hint: '7xxxxxxxx', length: 9, pattern: /^7\d{8}$/ },
  // Saudi mobiles: 05x without the trunk zero, so 9 digits starting with 5.
  { code: 'SA', label: 'Saudi Arabia', dialCode: '+966', hint: '5xxxxxxxx', length: 9, pattern: /^5\d{8}$/ }
]

const selectedPhoneCountry = computed(() => {
  if (String(locale.value || '').toLowerCase() === 'ro') return 'RO'
  return getCountryKey()
})

const selectedPhoneCountryMeta = computed(() =>
  phoneCountries.find((country) => country.code === selectedPhoneCountry.value) || phoneCountries[0]
)

// Valid when the digits match the country's pattern (prefix + length); the
// backend does the authoritative format check on submit (error 2031).
const isPhoneValid = computed(() =>
  selectedPhoneCountryMeta.value.pattern.test(phoneNumber.value)
)

// Keep the input digits-only and capped at the country's expected length.
function onPhoneInput(event) {
  const digits = event.target.value
    .replace(/\D/g, '')
    .slice(0, selectedPhoneCountryMeta.value.length)
  phoneNumber.value = digits
  event.target.value = digits
}

// Target country can change at runtime (language switch) — reset stale input.
watch(selectedPhoneCountry, () => {
  phoneNumber.value = ''
})

const loaders = {
  about: api.getAbout,
  contact: api.getLegalContact,
  faq: api.getLegalFaq,
  terms: api.getLegalTerms,
  privacy: api.getLegalPrivacy,
  cookies: api.getLegalCookies,
  customer_care: api.getLegalCustomerCare,
  unsubscribe: api.getLegalUnsubscribe
}

function unwrapData(response) {
  return response?.data ?? response
}

// The backend wraps every legal response in an envelope and puts the actual
// payload under a resource-named key, e.g. `{ ...meta, faq: [...] }`,
// `{ ...meta, contact: [...] }`. Content pages instead expose `content`
// directly (`{ ...meta, content: "..." }`). Find the first array value so we
// don't have to hardcode each resource key.
function firstArray(data) {
  if (!data || typeof data !== 'object') return null
  return Object.values(data).find(Array.isArray) || null
}

function normalizeItems(payload) {
  const data = unwrapData(payload)
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  return firstArray(data) || []
}

function normalizePayload(payload) {
  const data = unwrapData(payload)
  const list = Array.isArray(data) ? data : firstArray(data)
  if (list) {
    return {
      content: list
        .slice()
        .sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0))
        .map((item) => item?.content)
        .filter(Boolean)
        .join('\n\n')
    }
  }
  return data || {}
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function parseVariables(value) {
  if (!value) return {}
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

function replaceVariables(content, payload) {
  const variables = {
    ...parseVariables(payload.variables),
    EMAIL: payload.email,
    email: payload.email
  }

  return Object.entries(variables).reduce((text, [key, value]) => {
    if (value === null || value === undefined) return text
    return text
      .replaceAll(`#${key}#`, String(value))
      .replaceAll(`{{${key}}}`, String(value))
  }, content)
}

/**
 * Normalize newlines: backend may send `\n` as a literal two-char sequence
 * (backslash + n) instead of a real newline char. Convert both literal escape
 * sequences and real CR/CRLF into a single consistent `\n`.
 */
function normalizeNewlines(text) {
  return String(text || '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
}

// Block-level tags mean the backend already structured the layout — trust it as-is.
const BLOCK_HTML_RE = /<(?:p|div|ul|ol|li|h[1-6]|table|thead|tbody|tr|td|th|section|article|header|footer|blockquote|pre|figure|hr)[\s/>]/i
// Any tag at all (used to detect inline markup like <a>, <strong>, <em>).
const ANY_HTML_RE = /<[a-z][\s\S]*?>/i

/**
 * Convert backend content into safe display HTML. Handles 3 cases:
 *  1. Structured HTML (has block tags) → returned as-is.
 *  2. Mixed: plain text + inline tags (<a>, <strong>...) + newlines →
 *     newline formatting applied, inline tags preserved.
 *  3. Pure plain text → escaped, then newline formatting applied.
 * In all cases `\n\n` becomes a new paragraph and a single `\n` becomes `<br>`.
 */
function toHtml(content, payload = {}) {
  // fillPlaceholders: market values for literal [PLACEHOLDERS] (Calmasoul GB); no-op elsewhere.
  const text = normalizeNewlines(fillPlaceholders(replaceVariables(String(content || ''), payload))).trim()
  if (!text) return ''

  // Case 1: structured HTML — trust the backend layout.
  if (BLOCK_HTML_RE.test(text)) return text

  // Case 2 (inline markup) keeps tags; Case 3 (no markup) escapes.
  const hasInlineHtml = ANY_HTML_RE.test(text)
  const render = hasInlineHtml ? (s) => s : escapeHtml

  return text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const html = render(paragraph)
        // Collapse explicit <br> + any adjacent newline so we don't double the break.
        .replace(/\n?[ \t]*<br\s*\/?>[ \t]*\n?/gi, '<br>')
        .replace(/\n/g, '<br>')
      return `<p>${html}</p>`
    })
    .join('')
}

function currentApiLanguage() {
  return String(locale.value || 'en').toUpperCase()
}

function resetRecaptcha() {
  recaptchaToken.value = ''
  if (window.grecaptcha && recaptchaWidgetId.value !== null) {
    window.grecaptcha.reset(recaptchaWidgetId.value)
  }
}

function loadRecaptchaScript() {
  return new Promise((resolve, reject) => {
    // Already fully initialized.
    if (window.grecaptcha?.render) {
      resolve()
      return
    }

    // Inject the script once.
    if (!document.querySelector('script[data-recaptcha-v2]')) {
      const script = document.createElement('script')
      // hl = the page language (otherwise the widget follows the browser).
      script.src = `https://www.google.com/recaptcha/api.js?render=explicit&hl=${RECAPTCHA_HL[locale.value] || 'en'}`
      script.async = true
      script.defer = true
      script.dataset.recaptchaV2 = 'true'
      script.onerror = () => reject(new Error('Failed to load reCAPTCHA script'))
      document.head.appendChild(script)
    }

    // `script.onload` fires before grecaptcha.render is defined — poll until
    // the API is actually usable, with a timeout so we never hang forever.
    let waited = 0
    const interval = window.setInterval(() => {
      if (window.grecaptcha?.render) {
        window.clearInterval(interval)
        resolve()
      } else if ((waited += 100) >= 10000) {
        window.clearInterval(interval)
        reject(new Error('reCAPTCHA failed to initialize'))
      }
    }, 100)
  })
}

async function renderRecaptcha() {
  if (pageKey.value !== 'unsubscribe' || !recaptchaContainer.value || recaptchaWidgetId.value !== null) return
  await loadRecaptchaScript()
  // The widget iframe can't be styled by us — only its built-in light/dark
  // theme. Follow the site theme so it blends instead of a stark white box.
  const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
  recaptchaWidgetId.value = window.grecaptcha.render(recaptchaContainer.value, {
    sitekey: RECAPTCHA_SITE_KEY,
    theme,
    callback: (token) => {
      recaptchaToken.value = token
      submitError.value = ''
    },
    'expired-callback': () => {
      recaptchaToken.value = ''
    },
    'error-callback': () => {
      recaptchaToken.value = ''
      submitError.value = t('legal.unsubscribe_form.recaptcha_error')
    }
  })
}

async function submitUnsubscribe() {
  submitError.value = ''
  submitMessage.value = ''

  if (!phoneNumber.value) {
    submitError.value = t('legal.unsubscribe_form.phone_required')
    return
  }

  if (!recaptchaToken.value) {
    submitError.value = t('legal.unsubscribe_form.recaptcha_required')
    return
  }

  isSubmitting.value = true
  try {
    await api.unsubscribePhoneNumber({
      country: selectedPhoneCountry.value,
      language: currentApiLanguage(),
      phoneNumber: phoneNumber.value,
      recaptchaToken: recaptchaToken.value
    })
    submitMessage.value = t('legal.unsubscribe_form.success')
    phoneNumber.value = ''
    resetRecaptcha()
  } catch (error) {
    // Map known backend error codes to localized, user-friendly messages
    // instead of the raw "HTTP 500". Codes not listed (2001/2054/2055/2056/999)
    // are internal/frontend bugs → generic error.
    const code = error?.errorCode
    if (code === 2057) {
      // ERR_SUBSCRIPTION_ALREADY_CANCELED_FOR_USER — the desired end state
      // (no active subscription) is already true, so show it as a positive/info
      // message, not a red error.
      submitMessage.value = t('legal.unsubscribe_form.already_canceled')
      phoneNumber.value = ''
    } else {
      const ERROR_KEYS = {
        2048: 'not_found',          // ERR_SUBSCRIPTION_NOT_FOUND_FOR_USER
        2031: 'invalid_format',     // ERR_INVALID_NUMBER_FORMAT (user can fix)
        2027: 'blacklisted',        // ERR_IP_ADDRESS_IN_BLACKLIST
        2053: 'too_many_requests'   // ERR_PORTAL_TOO_MANY_UNSUB_REQUESTS
      }
      submitError.value = t(`legal.unsubscribe_form.${ERROR_KEYS[code] || 'error'}`)
    }
    resetRecaptcha()
  } finally {
    isSubmitting.value = false
  }
}

async function loadContent() {
  const loader = loaders[pageKey.value]
  if (!loader) return

  isLoading.value = true
  errorMessage.value = ''
  contentHtml.value = ''
  faqItems.value = []
  openFaqs.value.clear()

  try {
    const response = await loader(auth.accessCode)
    if (pageKey.value === 'faq') {
      faqItems.value = normalizeItems(response)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((item) => ({ ...item, answerHtml: toHtml(item.answer) }))
    } else {
      const payload = normalizePayload(response)
      contentHtml.value = toHtml(payload.content, payload)
    }
  } catch (error) {
    // The technical text ("HTTP 404", the backend's error_description) is in
    // English whatever the page language: keep it for the console only.
    console.warn('[legal]', pageKey.value, error?.errorCode ?? '', error?.message ?? error)
    errorMessage.value = t('common.error')
  } finally {
    isLoading.value = false
  }

  // Render reCAPTCHA only after isLoading is false — otherwise the form (and
  // its container ref) is not yet in the DOM and the widget is never mounted.
  if (pageKey.value === 'unsubscribe') {
    await nextTick()
    try {
      await renderRecaptcha()
    } catch (e) {
      console.warn('reCAPTCHA render failed:', e?.message || e)
    }
  }
}

watch(pageKey, loadContent, { immediate: true })
// Two-language countries (SA: Arabic / English): the texts come from the
// backend per language, so reload them when the visitor switches.
watch(locale, loadContent)

onBeforeUnmount(() => {
  recaptchaWidgetId.value = null
})
</script>

<style scoped>
/* Distinct page background so the content area separates clearly from the
   translucent navbar (which shares --bg-base) and makes the white cards pop. */
.legal-view {
  min-height: 100vh;
  background: var(--bg-muted);
}

.legal-page {
  width: min(900px, calc(100% - 32px));
  margin: 0 auto;
  /* Top padding clears the fixed navbar — AppNavbarPublic for guests,
     AppNavbarAuth (from App.vue) for logged-in users — both ~--navbar-height. */
  padding: calc(var(--navbar-height) + 40px) 0 96px;
}

.legal-hero {
  margin-bottom: 28px;
}

.legal-hero h1 {
  margin: 0;
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: clamp(36px, 7vw, 64px);
  line-height: 1.05;
}

.legal-summary {
  max-width: 720px;
  margin: 20px 0 0;
  color: var(--text-secondary);
  font-size: 18px;
  line-height: 1.7;
}

.legal-card {
  padding: 32px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xl);
  background: var(--bg-surface);
  color: var(--text-secondary);
  line-height: 1.8;
}

.legal-card p {
  margin: 0;
}

.legal-state {
  display: grid;
  gap: 16px;
}

/* Static intro card above the backend-loaded contact content. */
.legal-intro {
  display: grid;
  gap: 14px;
  margin-bottom: 24px;
}

.legal-intro__link {
  color: var(--brand-primary);
  font-weight: 600;
}

/* Backend contact details rendered inside the same card, below the intro.
   Separated by a rule and visually emphasized (larger, bolder). */
.contact-details {
  margin-top: 4px;
  padding-top: 18px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 600;
}

.contact-details--state {
  font-weight: 500;
  color: var(--text-secondary);
}

.contact-details :deep(p) {
  margin: 0 0 10px;
}

.contact-details :deep(p:last-child) {
  margin-bottom: 0;
}

/* Email / phone are usually mailto:/tel: links — make them stand out. */
.contact-details :deep(a) {
  color: var(--brand-primary);
  font-weight: 700;
}

.legal-retry {
  justify-self: start;
  border: 0;
  border-radius: var(--radius-full);
  padding: 10px 18px;
  background: var(--brand-primary);
  /* Per-brand: dark text on light primaries (Innerawake lime), white on dark. */
  color: var(--brand-on-primary, white);
  font-weight: 700;
  cursor: pointer;
}

.legal-faq {
  display: grid;
  gap: 0;
}

.legal-faq__item {
  border-bottom: 1px solid var(--border-subtle);
}

.legal-faq__item:last-child {
  border-bottom: 0;
}

.legal-faq__heading {
  margin: 0;
}

/* Question row = full-width toggle button. */
.legal-faq__q {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 0;
  background: transparent;
  border: 0;
  cursor: pointer;
  text-align: left;
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: 20px;
  line-height: 1.35;
  transition: color var(--duration-fast);
}

.legal-faq__q:hover {
  color: var(--brand-primary);
}

.legal-faq__chev {
  flex-shrink: 0;
  color: var(--text-secondary);
  transition: transform var(--duration-fast) ease;
}

.legal-faq__item--open .legal-faq__chev {
  transform: rotate(180deg);
}

/* Smooth height animation via grid-template-rows 0fr → 1fr. */
.legal-faq__a-wrap {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--duration-fast) ease;
}

.legal-faq__item--open .legal-faq__a-wrap {
  grid-template-rows: 1fr;
}

.legal-faq__a-inner {
  overflow: hidden;
}

.legal-faq__a-inner .legal-content {
  padding-bottom: 22px;
}

.legal-content :deep(p) {
  margin: 0 0 18px;
}

.legal-content :deep(p:last-child) {
  margin-bottom: 0;
}

.legal-content :deep(h2),
.legal-content :deep(h3) {
  margin: 32px 0 12px;
  color: var(--text-primary);
  font-family: var(--font-display);
  line-height: 1.25;
}

.legal-content :deep(ul),
.legal-content :deep(ol) {
  padding-left: 24px;
  margin: 0 0 18px;
}

.legal-content :deep(a) {
  color: var(--brand-primary);
  overflow-wrap: anywhere;
}

.legal-content :deep(li) {
  margin-bottom: 6px;
}

/* Two-column tables (e.g. purpose / legal basis): wrap, never scroll the page. */
.legal-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0 0 18px;
  table-layout: fixed;
}

.legal-content :deep(th),
.legal-content :deep(td) {
  padding: 10px 12px;
  border: 1px solid var(--border-subtle);
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
}

.legal-content :deep(th) {
  color: var(--text-primary);
  font-weight: 700;
}

.unsubscribe-card {
  margin-top: 24px;
}

.unsubscribe-form {
  display: grid;
  gap: 22px;
}

.form-row {
  display: grid;
  gap: 8px;
}

.form-row label {
  color: var(--text-primary);
  font-weight: 700;
}

.form-row select,
.phone-input input {
  width: 100%;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-base);
  color: var(--text-primary);
  font: inherit;
}

.form-row select {
  padding: 12px 14px;
}

.phone-input {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  overflow: hidden;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-base);
  transition: border-color var(--duration-fast), box-shadow var(--duration-fast);
}

/* Highlight when the entered number is valid for the selected country. */
.phone-input--valid {
  border-color: #16a34a;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.15);
}

.phone-input span {
  padding: 0 14px;
  color: var(--text-secondary);
  font-weight: 700;
}

.phone-input input {
  border: 0;
  border-left: 1px solid var(--border-default);
  border-radius: 0;
  padding: 12px 14px;
}

.form-hint {
  color: var(--text-muted);
  font-size: 13px;
}

.recaptcha-box {
  min-height: 78px;
}

.form-message {
  padding: 12px 14px;
  border-radius: var(--radius-lg);
  font-weight: 600;
}

.form-message--error {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
}

.form-message--success {
  background: rgba(34, 197, 94, 0.12);
  color: #16a34a;
}

.legal-warning {
  margin-bottom: 24px;
  border-color: rgba(245, 158, 11, 0.35);
  background: rgba(245, 158, 11, 0.08);
}

.legal-retry:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

@media (max-width: 640px) {
  .legal-page {
    padding: 48px 0 72px;
  }

  .legal-card {
    padding: 24px;
  }
}
</style>
