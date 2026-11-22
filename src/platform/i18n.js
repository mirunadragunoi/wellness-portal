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
import { i18n, setLocale, applyMarketOverlay } from '@/i18n'
import { getBrandKey } from '@/config/brand'
import baseAr from '@/i18n/locales/ar.json'

const UNTRANSLATED = '[EN] '

const appLocales = import.meta.glob('./locales/*.json', { eager: true, import: 'default' })
// Doar fișierul `ar` al brandului activ (chunk separat per brand).
const brandAr = import.meta.glob('../brands/*/i18n/locales/ar.json', { import: 'default' })

function strip(node) {
  if (typeof node === 'string') return node.startsWith(UNTRANSLATED) ? node.slice(UNTRANSLATED.length) : node
  if (Array.isArray(node)) return node.map(strip)
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, strip(v)]))
  return node
}

export async function installAppI18n(rvd) {
  const g = i18n.global

  const loader = brandAr[`../brands/${getBrandKey()}/i18n/locales/ar.json`]
  if (rvd.config.languages.includes('ar')) {
    g.setLocaleMessage('ar', strip(baseAr))
    if (loader) g.mergeLocaleMessage('ar', strip(await loader()))
  }

  for (const [path, msgs] of Object.entries(appLocales)) {
    const lang = path.match(/\/(\w+)\.json$/)[1]
    if (rvd.config.languages.includes(lang)) g.mergeLocaleMessage(lang, strip(msgs))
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
}
