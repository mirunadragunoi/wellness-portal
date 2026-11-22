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
const CONSENT_EXEMPT = new Set(['app-consent', 'dologin'])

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
  let restored = false
  try {
    const stored = await rvd.session.load()
    if (stored?.accessCode && !auth.isLoggedIn) {
      auth.accessCode = stored.accessCode
      auth.isLoggedIn = true
      restored = true
      console.info('[app] sesiune restaurată din', rvd.session.backend)
    } else if (!stored && auth.isLoggedIn && auth.accessCode) {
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
    const current = router.currentRoute.value.name
    if (current !== 'access-expired' && current !== 'login' && current !== 'dologin') {
      router.replace({ name: 'access-expired' })
    }
  })

  rvd.deepLinks.onOpen(path => router.push(path))

  app.mount('#app')
  rvd.mark('vue-mounted')
  router.isReady().then(() => rvd.mark('router-ready'))
}
