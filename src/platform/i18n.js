/**
 * i18n pentru build-ul de aplicație. Importat doar din platform/app.js, deci nu
 * ajunge în bundle-ul web.
 *
 *  - `ar`: base + brand, generate din `en` cu valorile marcate `[EN] ` (de tradus);
 *    marcajul se scoate la încărcare, deci userul vede textul englezesc ca fallback.
 *  - textele noi ale aplicației (`app.*`: ecranul de start, consimțământ, acces expirat),
 *    în platform/locales/*.json, pentru toate limbile.
 *
 * Raportul de chei lipsă / netraduse: `pnpm i18n:report` în rvd-mobile-portals.
 */
import { i18n, setLocale, applyMarketOverlay, availableLocales, LOCALE_LABELS } from '@/i18n'
import { getBrandKey } from '@/config/brand'
import baseAr from '@/i18n/locales/ar.json'

const UNTRANSLATED = '[EN] '

const appLocales = import.meta.glob('./locales/*.json', { eager: true, import: 'default' })
// Doar fișierul `ar` al brandului activ (chunk separat per brand).
const brandAr = import.meta.glob('../brands/*/i18n/locales/ar.json', { import: 'default' })

// Bidi (RTL): caractere Unicode de izolare (UAX #9), invizibile.
const LRI = '⁦' // left-to-right isolate
const FSI = '⁨' // first-strong isolate
const PDI = '⁩' // pop directional isolate
// „5–10”, „1-5”, „2,5–3”: în paragraf RTL, linia dintre numere preia direcția RTL și
// intervalul apare inversat („10–5”). Izolat ca LTR, se citește corect și în arabă.
const NUMERIC_RANGE = /(\d+(?:[.,]\d+)?)(\s*[–—-]\s*)(\d+(?:[.,]\d+)?)/g

/** Pluralele vue-i18n („a | b”) se tratează pe segmente, ca izolatele să rămână pereche. */
const perSegment = (s, fn) => s.split(' | ').map(fn).join(' | ')

/**
 * Pregătește un mesaj: scoate marcajul [EN]. Pentru limbile RTL, textul netradus
 * (englezesc) e izolat întreg (FSI…PDI), iar în cel tradus se izolează intervalele numerice.
 */
function prepare(node, rtl) {
  if (typeof node === 'string') {
    const untranslated = node.startsWith(UNTRANSLATED)
    const text = untranslated ? node.slice(UNTRANSLATED.length) : node
    if (!rtl) return text
    return untranslated
      ? perSegment(text, seg => `${FSI}${seg}${PDI}`)
      : perSegment(text, seg => seg.replace(NUMERIC_RANGE, `${LRI}$1$2$3${PDI}`))
  }
  if (Array.isArray(node)) return node.map(n => prepare(n, rtl))
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, prepare(v, rtl)]))
  return node
}

export async function installAppI18n(rvd) {
  const g = i18n.global
  const isRtl = lang => rvd.config.rtlLanguages.includes(lang)

  const loader = brandAr[`../brands/${getBrandKey()}/i18n/locales/ar.json`]
  if (rvd.config.languages.includes('ar')) {
    g.setLocaleMessage('ar', prepare(baseAr, isRtl('ar')))
    if (loader) g.mergeLocaleMessage('ar', prepare(await loader(), isRtl('ar')))
  }

  for (const [path, msgs] of Object.entries(appLocales)) {
    const lang = path.match(/\/(\w+)\.json$/)[1]
    if (rvd.config.languages.includes(lang)) g.mergeLocaleMessage(lang, prepare(msgs, isRtl(lang)))
  }

  // Țara se află la login: aplicăm overlay-ul de piață când o avem (inclusiv la restaurarea sesiunii).
  let appliedCountry = ''
  const sync = ({ country, language }) => {
    if (country && country !== appliedCountry) {
      appliedCountry = country
      applyMarketOverlay(country)
    }
    if (language && language !== g.locale.value) setLocale(language)
  }
  rvd.context.onChange(sync)
  sync({ country: rvd.context.country, language: rvd.context.language })

  // Limbile afișate = app.brand.json ∩ /config (RvdMobile.languages, ADR 0005). Lista efectivă e
  // aceeași referință ca `supportedLanguages` din i18n; aici ținem la zi și lista selectorului de
  // limbă (`availableLocales`, calculată o dată la încărcarea modulului). Limba curentă se
  // reevaluează prin contextul de mai sus (`sync`).
  const syncSelector = list => {
    availableLocales.splice(0, availableLocales.length, ...list.map(code => ({ code, label: LOCALE_LABELS[code] || code.toUpperCase() })))
  }
  if (rvd.languages) {
    syncSelector(rvd.languages.current)
    rvd.languages.onChange(syncSelector)
  }
}
