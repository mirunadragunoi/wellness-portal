/**
 * Bootstrap pentru build-ul de aplicație (VITE_PLATFORM=app). Încărcat dinamic
 * din main.js doar pe app, deci nu ajunge în bundle-ul web.
 *
 *  1. i18n de app: limbile brandului (inclusiv `ar`), limba telefonului, RTL, textele `app.*`;
 *  2. restaurează sesiunea din Keystore/Keychain (supraviețuiește ștergerii
 *     datelor WebView-ului) și reia navigarea inițială cu ea;
 *  3. consimțământul pentru analytics (o singură dată, dacă brandul are features.analytics);
 *  4. leagă access gate-ul (401 → /access-expired) și deep link-urile;
 *  5. montează aplicația.
 *
 * API-ul mobil (`RvdMobile.auth.mode = mobile-v1`, ADR 0005), în plus:
 *  - GET /mobile/v1/config la pornire: 426 → ecranul „Actualizare obligatorie” (blocant), 503 → mentenanță;
 *  - GET /mobile/v1/me la pornire și la revenirea în foreground: acces inactiv → „Acces expirat”;
 *  - sesiunea închisă din afară (refresh respins, limita de device-uri, cont șters) → login cu motivul.
 */
import { h } from 'vue'
import { Icon, addCollection } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { native } from '@/config/platform'
import { installAppI18n } from './i18n'
import './app.css'

/** Rutele în care userul nu e trimis automat spre home după restaurarea sesiunii. */
const ENTRY_ROUTES = new Set(['login', 'app-welcome'])
/** Rutele accesibile înainte de răspunsul la consimțământ (ecranul însuși + paginile legale). */
const CONSENT_EXEMPT = new Set(['app-consent', 'dologin', 'app-update', 'app-maintenance'])

/**
 * Iconițele direcționale (săgeți, chevron-uri) trebuie oglindite în RTL. Iconify nu pune
 * numele iconiței în DOM, așa că înlocuim componenta globală `Icon` cu una care adaugă
 * clasa `icon--dir` (stilizată în app.css). Componentele care importă `Icon` local nu
 * sunt acoperite (4 fișiere, de verificat în RTL).
 */
const DIRECTIONAL = /(?:^|:)(?:arrow|chevron|chevrons|caret|move)-(?:left|right)\b/
function DirectionalIcon(props, { attrs }) {
  const dir = typeof attrs.icon === 'string' && DIRECTIONAL.test(attrs.icon)
  return h(Icon, dir ? { ...attrs, class: [attrs.class, 'icon--dir'] } : attrs)
}

/**
 * Iconițele folosite de bundle, servite local din www/rvd-icons.json (generat de
 * rvd-mobile-portals: pnpm icons:fetch). Înregistrate înainte de mount, ca Iconify
 * să nu le mai ceară de la api.iconify.design → apar și fără rețea.
 */
async function registerLocalIcons() {
  try {
    const res = await fetch('/rvd-icons.json')
    for (const collection of await res.json()) addCollection(collection)
  } catch (e) {
    console.error('[app] iconițe locale indisponibile, Iconify va folosi API-ul', e)
  }
}

export async function bootstrapApp({ app, router, pinia }) {
  const rvd = native()
  if (!rvd) {
    console.error('[app] window.RvdMobile lipsește: rvd-mobile.js nu a fost încărcat. Pornesc ca web.')
    app.mount('#app')
    return
  }
  rvd.mark('vue-bootstrap')
  document.documentElement.classList.add('is-app', `is-app--${rvd.platform.name}`)
  app.component('Icon', DirectionalIcon)
  await registerLocalIcons()

  const auth = useAuthStore(pinia)
  const mobileV1 = rvd.auth?.mode === 'mobile-v1'
  let restored = false
  try {
    const stored = await rvd.session.load()
    // mobile-v1: o sesiune fără tokenuri (salvată de un build legacy) nu e validă → login din nou.
    const usable = !!stored?.accessCode && (!mobileV1 || !!stored.accessToken)
    if (usable && !auth.isLoggedIn) {
      auth.accessCode = stored.accessCode
      auth.isLoggedIn = true
      restored = true
      console.info('[app] sesiune restaurată din', rvd.session.backend)
    } else if (mobileV1 && !usable && auth.isLoggedIn) {
      auth.clearLocal()
    } else if (!mobileV1 && !stored && auth.isLoggedIn && auth.accessCode) {
      // Migrare: sesiune veche doar în localStorage → o copiem în storage-ul securizat.
      await rvd.session.save({ accessCode: auth.accessCode, country: '', savedAt: new Date().toISOString() })
    }
  } catch (e) {
    console.error('[app] restaurare sesiune', e)
  }

  // După session.load: contextul știe țara (overlay de piață) și limba salvată.
  try {
    await installAppI18n(rvd)
  } catch (e) {
    console.error('[app] i18n', e)
  }

  // app.use(router) a pornit deja navigarea inițială cu userul nelogat (→ /welcome sau /login).
  // O reluăm acum, cu sesiunea restaurată (guard-urile îl trimit pe home).
  if (restored) {
    await router.isReady()
    const cur = router.currentRoute.value
    if (ENTRY_ROUTES.has(cur.name)) {
      const target = typeof cur.query.redirect === 'string' ? cur.query.redirect : { name: 'home' }
      await router.replace(target)
    }
  }

  const goExpired = () => {
    const current = router.currentRoute.value.name
    if (!['access-expired', 'login', 'dologin', 'app-update'].includes(current)) router.replace({ name: 'access-expired' })
  }
  const goLogin = query => {
    auth.clearLocal()
    if (router.currentRoute.value.name !== 'login') router.replace({ name: 'login', query })
  }
  /** GET /me: la pornire, la revenirea în foreground și după un 401 pe conținut. */
  const checkAccess = async () => {
    if (!auth.isLoggedIn) return
    const r = await rvd.auth.checkAccess()
    console.info('[app] /me →', r)
    if (r === 'expired') goExpired()
    else if (r === 'logged_out' && auth.isLoggedIn) goLogin({ reason: 'session_revoked' })
    // Abonamentul reînnoit (la foreground): același refresh token merge, userul intră fără cod.
    else if (r === 'active' && router.currentRoute.value.name === 'access-expired') router.replace({ name: 'home' })
  }

  let forced = null
  if (mobileV1) {
    try {
      await rvd.remote.load()
    } catch (e) {
      if (e?.kind === 'upgrade_required') forced = 'app-update'
      else if (e?.kind === 'maintenance') forced = 'app-maintenance'
      else console.warn('[app] /mobile/v1/config indisponibil', e?.code || e)
    }
    rvd.auth.on('upgradeRequired', () => {
      forced = 'app-update'
      router.replace({ name: 'app-update' })
    })
    rvd.auth.on('maintenance', () => router.replace({ name: 'app-maintenance' }))
    rvd.auth.on('accessExpired', goExpired)
    rvd.auth.on('loggedOut', reason => {
      if (reason !== 'user') goLogin({ reason })
    })
    // Actualizarea obligatorie blochează orice altă navigare.
    router.beforeEach(to => (forced && to.name !== forced ? { name: forced } : true))
    await router.isReady()
    if (forced && router.currentRoute.value.name !== forced) await router.replace({ name: forced })
    rvd.access.onResume(() => {
      rvd.remote.load().then(() => (forced = null)).catch(() => {})
      checkAccess()
    })
  }

  // Consimțământ analytics: o singură dată, înaintea oricărui alt ecran (în afară de cele legale).
  await rvd.analytics.ready
  const needsConsent = (to) => rvd.analytics.needsConsent() && !CONSENT_EXEMPT.has(to.name) && !to.meta?.legalKey
  router.beforeEach(to => (needsConsent(to) ? { name: 'app-consent', query: { redirect: to.fullPath } } : true))
  await router.isReady()
  if (needsConsent(router.currentRoute.value)) {
    await router.replace({ name: 'app-consent', query: { redirect: router.currentRoute.value.fullPath } })
  }
  router.afterEach(to => rvd.analytics.screen(String(to.name || to.path)))

  rvd.access.onDenied(() => {
    // mobile-v1: un 401 pe conținut se verifică prin /me (acces expirat vs. sesiune pierdută).
    if (mobileV1) return checkAccess()
    const current = router.currentRoute.value.name
    if (current !== 'access-expired' && current !== 'login' && current !== 'dologin') {
      router.replace({ name: 'access-expired' })
    }
  })

  rvd.deepLinks.onOpen(path => router.push(path))

  app.mount('#app')
  rvd.mark('vue-mounted')
  // /me după mount: offline sau lent, nu întârzie primul ecran (conținutul descărcat rămâne accesibil).
  if (mobileV1 && !forced) checkAccess()
  router.isReady().then(() => rvd.mark('router-ready'))
}
