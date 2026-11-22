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

// Market overlays (brand × country), merged last. Calmasoul GB: regulated
// wording (no outcome claims, "Subscribe" CTAs), British spelling.
import wellness3GbEn from '@/brands/wellness3/i18n/markets/gb.en.json'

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
  wellness3: { en: wellness3En, ro: wellness3Ro, cz: wellness3Cz, fr: wellness3Fr, se: wellness3Se }
}

const BASE_LOCALES = { en: baseEn, ro: baseRo, cz: baseCz, sk: baseSk, lv: baseLv, fr: baseFr, se: baseSe }

const MARKET_LOCALES = {
  wellness3: { GB: { en: wellness3GbEn } }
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

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages,
  globalInjection: true
})

if (RTL_SMOKE && typeof document !== 'undefined') {
  document.documentElement.setAttribute('dir', 'rtl')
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

/** App: `dir` pe <html> după limbă (ar → rtl). Pe web nu se atinge. */
export function applyDirection(locale) {
  if (!IS_APP || RTL_SMOKE || typeof document === 'undefined') return
  const rtl = native()?.context?.isRtl(locale) || false
  document.documentElement.setAttribute('dir', rtl ? 'rtl' : 'ltr')
}

if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('lang', htmlLang(initialLocale))
  applyDirection(initialLocale)
}

export function setLocale(locale) {
  if (!supportedLanguages.includes(locale)) return
  i18n.global.locale.value = locale
  if (IS_APP) {
    native()?.context?.setLanguage(locale).catch(e => console.error('[app] setLanguage', e))
  } else {
    setCookie(cookieName, locale)
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('lang', htmlLang(locale))
    applyDirection(locale)
  }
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
  ...(IS_APP ? { ar: 'العربية' } : {})
}

export const availableLocales = supportedLanguages.map(code => ({
  code,
  label: LOCALE_LABELS[code] || code.toUpperCase()
}))
