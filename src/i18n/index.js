import { createI18n } from 'vue-i18n'

import baseEn from '@/i18n/locales/en.json'
import baseRo from '@/i18n/locales/ro.json'
import baseCz from '@/i18n/locales/cz.json'
import baseSk from '@/i18n/locales/sk.json'
import baseLv from '@/i18n/locales/lv.json'
import baseFr from '@/i18n/locales/fr.json'
// 'se' is the project's code for Swedish (country-derived, like 'cz' for
// Czech); the ISO language code 'sv' only appears in <html lang>, see htmlLang().
import baseSe from '@/i18n/locales/se.json'
import baseAr from '@/i18n/locales/ar.json'

import wellnessEn from '@/brands/wellness/i18n/locales/en.json'
import wellnessRo from '@/brands/wellness/i18n/locales/ro.json'
import wellnessCz from '@/brands/wellness/i18n/locales/cz.json'
import wellnessSk from '@/brands/wellness/i18n/locales/sk.json'
import wellnessLv from '@/brands/wellness/i18n/locales/lv.json'

import wellness2En from '@/brands/wellness2/i18n/locales/en.json'
import wellness2Ro from '@/brands/wellness2/i18n/locales/ro.json'

import wellness3En from '@/brands/wellness3/i18n/locales/en.json'
import wellness3Ro from '@/brands/wellness3/i18n/locales/ro.json'
import wellness3Cz from '@/brands/wellness3/i18n/locales/cz.json'
import wellness3Fr from '@/brands/wellness3/i18n/locales/fr.json'
import wellness3Se from '@/brands/wellness3/i18n/locales/se.json'
import wellness3Ar from '@/brands/wellness3/i18n/locales/ar.json'

// Market overlays (brand × country), merged last. Calmasoul GB: regulated
// wording (no outcome claims, "Subscribe" CTAs), British spelling.
import wellness3GbEn from '@/brands/wellness3/i18n/markets/gb.en.json'
// Calmasoul SA: no outcome claims in onboarding (same rule as GB, see hidesClaims()).
import wellness3SaEn from '@/brands/wellness3/i18n/markets/sa.en.json'
import wellness3SaAr from '@/brands/wellness3/i18n/markets/sa.ar.json'

import { getBrandConfig, getBrandKey, getCountry, getCountryKey } from '@/config/brand'
import { getMarket } from '@/config/market'
import { getCookie, setCookie } from '@/utils/cookies'
import { IS_APP, RTL_SMOKE, native } from '@/config/platform'

function mergeMessages(base, override) {
  const out = { ...base }
  for (const [k, v] of Object.entries(override || {})) {
    const baseVal = out[k]
    if (baseVal && typeof baseVal === 'object' && !Array.isArray(baseVal) && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = mergeMessages(baseVal, v)
    } else {
      out[k] = v
    }
  }
  return out
}

const BRAND_LOCALES = {
  wellness: { en: wellnessEn, ro: wellnessRo, cz: wellnessCz, sk: wellnessSk, lv: wellnessLv },
  wellness2: { en: wellness2En, ro: wellness2Ro },
  wellness3: { en: wellness3En, ro: wellness3Ro, cz: wellness3Cz, fr: wellness3Fr, se: wellness3Se, ar: wellness3Ar }
}

const BASE_LOCALES = { en: baseEn, ro: baseRo, cz: baseCz, sk: baseSk, lv: baseLv, fr: baseFr, se: baseSe, ar: baseAr }

const MARKET_LOCALES = {
  wellness3: { GB: { en: wellness3GbEn }, SA: { en: wellness3SaEn, ar: wellness3SaAr } }
}

const brand = getBrandConfig()
const brandKey = getBrandKey()
const country = getCountry()
const countryKey = getCountryKey()
const brandOverrides = BRAND_LOCALES[brandKey] || {}
// App: țara se află abia la login, deci overlay-ul de piață se aplică atunci
// (applyMarketOverlay, apelat din platform/). Înainte de login: fără overlay.
const marketOverrides = IS_APP ? {} : (MARKET_LOCALES[brandKey]?.[countryKey] || {})

/** App: aplică overlay-ul de piață (ex. Calmasoul GB) după ce țara e cunoscută din login. */
export function applyMarketOverlay(countryCode) {
  const overlay = MARKET_LOCALES[brandKey]?.[countryCode]
  if (!overlay) return
  for (const [lang, msgs] of Object.entries(overlay)) i18n.global.mergeLocaleMessage(lang, msgs)
}

function buildMessages() {
  const out = {}
  for (const [lang, base] of Object.entries(BASE_LOCALES)) {
    out[lang] = mergeMessages(mergeMessages(base, brandOverrides[lang] || {}), marketOverrides[lang] || {})
  }
  return out
}

const cookieName = `${brand.storagePrefix}-locale-${countryKey}`

// App: o singură aplicație pentru toate țările → limbile sunt toate limbile brandului
// (app.brand.json → i18n.languages, inclusiv `ar`), nu limbile țării din subdomeniu.
// Limba inițială: alegerea userului > limba telefonului > fallback (RvdMobile.context).
const appLanguages = IS_APP ? (native()?.config?.languages || country.languages) : null
const supportedLanguages = appLanguages || country.languages

function readSavedLocale() {
  if (IS_APP) {
    const lang = native()?.context?.language
    return lang && supportedLanguages.includes(lang) ? lang : 'en'
  }
  const saved = getCookie(cookieName)
  if (saved && country.languages.includes(saved)) return saved
  return country.defaultLanguage
}

// Spike V8 (doar VITE_PLATFORM=app + VITE_RTL_SMOKE=1): locale `ar` stub = cheile
// din `en` prefixate cu text arab (ca algoritmul bidi să le trateze RTL) + dir="rtl".
function rtlStub(node) {
  if (typeof node === 'string') return `عربي ${node}`
  if (Array.isArray(node)) return node.map(rtlStub)
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, rtlStub(v)]))
  }
  return node
}

const messages = buildMessages()
if (RTL_SMOKE) messages.ar = rtlStub(messages.en)

const initialLocale = RTL_SMOKE ? 'ar' : readSavedLocale()

/**
 * Arabic plural forms for messages used with a count, written with the number
 * as digits: "{n} دقيقة | {n} دقيقتان | {n} دقائق | {n} دقيقة"
 *   1 → one · 2 → two · 3–10 (also 103–110…) → few · everything else → many/other.
 * A message with fewer than 4 forms falls back to its last form.
 */
function arabicPlural(choice, choicesLength) {
  const n = Math.abs(Number(choice))
  const mod100 = n % 100
  let index = 3
  if (n === 1) index = 0
  else if (n === 2) index = 1
  else if (mod100 >= 3 && mod100 <= 10) index = 2
  return Math.min(index, choicesLength - 1)
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages,
  pluralRules: { ar: arabicPlural },
  globalInjection: true
})

/**
 * Right-to-left locales. <html dir> flips the whole layout: flex and grid
 * mirror on their own, component CSS uses logical properties
 * (margin-inline-*, inset-inline-*, text-align: start/end) and
 * direction-bound glyphs (arrows, chevrons) carry .rtl-flip.
 */
export const RTL_LOCALES = new Set(['ar'])

export function isRtlLocale(locale) {
  return RTL_LOCALES.has(locale)
}

/**
 * Fonts for scripts the brand fonts do not cover, loaded only when that
 * locale is shown (the Latin portals never download them). The brand's CSS
 * puts them first for :root[lang="ar"].
 */
const LOCALE_FONT_HREF = {
  ar: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap'
}

function ensureLocaleFont(locale) {
  const href = LOCALE_FONT_HREF[locale]
  if (!href || typeof document === 'undefined') return
  const id = `locale-font-${locale}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

/**
 * What the page declares as its language: the market's value when it has one
 * ('en-GB' on Calmasoul GB, 'sv-SE' on Calmasoul SE), otherwise the bare
 * locale. The market is consulted for EVERY locale, not only 'en' — on SE the
 * locale is 'se', which is Northern Sami to a screen reader and to Google,
 * while the page is written in Swedish.
 */
// App: piața (deci htmlLang) nu se știe înainte de login; codurile proprii ale
// portalului se traduc în ISO 639-1 (cz → cs, se → sv).
const APP_HTML_LANG = { cz: 'cs', se: 'sv' }

function htmlLang(locale) {
  if (IS_APP) return APP_HTML_LANG[locale] || locale
  return getMarket()?.htmlLang || locale
}

function applyDocumentLocale(locale) {
  if (typeof document === 'undefined') return
  // App: fonturile vin local (www/fonts, din rvd-mobile-portals), nu de pe Google Fonts.
  if (!IS_APP) ensureLocaleFont(locale)
  document.documentElement.setAttribute('lang', htmlLang(locale))
  document.documentElement.setAttribute('dir', isRtlLocale(locale) ? 'rtl' : 'ltr')
}

applyDocumentLocale(initialLocale)

export function setLocale(locale) {
  if (!supportedLanguages.includes(locale)) return
  i18n.global.locale.value = locale
  if (IS_APP) {
    native()?.context?.setLanguage(locale).catch(e => console.error('[app] setLanguage', e))
  } else {
    setCookie(cookieName, locale)
  }
  applyDocumentLocale(locale)
}

export function getCurrentLocale() {
  return i18n.global.locale.value
}

export const LOCALE_LABELS = {
  en: 'English',
  ro: 'Română',
  cz: 'Čeština',
  sk: 'Slovenčina',
  lv: 'Latviešu',
  fr: 'Français',
  se: 'Svenska',
  ar: 'العربية'
}

/** Short label on the two-language toggle: the language you switch TO. */
export const LOCALE_SHORT_LABELS = {
  en: 'EN',
  ar: 'عربي'
}

export const availableLocales = supportedLanguages.map(code => ({
  code,
  label: LOCALE_LABELS[code] || code.toUpperCase()
}))
