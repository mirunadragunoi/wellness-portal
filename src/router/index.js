import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getBrandKey, getRegistrationUrl } from '@/config/brand'
import { withMerchantRef } from '@/config/merchantRef'
import { api } from '@/services/api'
import { IS_APP } from '@/config/platform'

// Routes whose :id param is a store.product id — used to attach `product` to
// the 603 page_view event on product pages (audio meditation, yoga video).
const PRODUCT_ROUTES = new Set(['session', 'practice-video'])

const brand = getBrandKey()

const brandViews = {
  wellness: {
    landing: () => import('@/brands/wellness/views/LandingView.vue'),
    login: () => import('@/brands/wellness/views/auth/LoginView.vue'),
    signup: () => import('@/brands/wellness/views/auth/SignupView.vue'),
    onboarding: () => import('@/brands/wellness/views/OnboardingView.vue'),
    home: () => import('@/brands/wellness/views/HomeView.vue'),
    explore: () => import('@/brands/wellness/views/ExploreView.vue'),
    session: () => import('@/brands/wellness/views/session/SessionView.vue'),
    breathing: () => import('@/brands/wellness/views/breathing/BreathingView.vue'),
    practice: () => import('@/brands/wellness/views/PracticeView.vue'),
    practiceVideo: () => import('@/brands/wellness/views/PracticeVideoView.vue'),
    listen: () => import('@/brands/wellness/views/ListenView.vue'),
    learn: () => import('@/brands/wellness/views/learn/LearnView.vue'),
    article: () => import('@/brands/wellness/views/learn/ArticleView.vue'),
    progress: () => import('@/brands/wellness/views/ProgressView.vue'),
    profile: () => import('@/brands/wellness/views/ProfileView.vue')
  },
  wellness2: {
    landing: () => import('@/brands/wellness2/views/LandingView.vue'),
    login: () => import('@/brands/wellness2/views/auth/LoginView.vue'),
    signup: () => import('@/brands/wellness2/views/auth/SignupView.vue'),
    onboarding: () => import('@/brands/wellness2/views/OnboardingView.vue'),
    home: () => import('@/brands/wellness2/views/HomeView.vue'),
    explore: () => import('@/brands/wellness2/views/ExploreView.vue'),
    session: () => import('@/brands/wellness2/views/session/SessionView.vue'),
    breathing: () => import('@/brands/wellness2/views/breathing/BreathingView.vue'),
    practice: () => import('@/brands/wellness2/views/PracticeView.vue'),
    practiceVideo: () => import('@/brands/wellness2/views/PracticeVideoView.vue'),
    listen: () => import('@/brands/wellness2/views/ListenView.vue'),
    learn: () => import('@/brands/wellness2/views/learn/LearnView.vue'),
    article: () => import('@/brands/wellness2/views/learn/ArticleView.vue'),
    progress: () => import('@/brands/wellness2/views/ProgressView.vue'),
    profile: () => import('@/brands/wellness2/views/ProfileView.vue')
  },
  wellness3: {
    landing: () => import('@/brands/wellness3/views/LandingView.vue'),
    login: () => import('@/brands/wellness3/views/auth/LoginView.vue'),
    signup: () => import('@/brands/wellness3/views/auth/SignupView.vue'),
    onboarding: () => import('@/brands/wellness3/views/OnboardingView.vue'),
    home: () => import('@/brands/wellness3/views/HomeView.vue'),
    explore: () => import('@/brands/wellness3/views/ExploreView.vue'),
    session: () => import('@/brands/wellness3/views/session/SessionView.vue'),
    breathing: () => import('@/brands/wellness3/views/breathing/BreathingView.vue'),
    practice: () => import('@/brands/wellness3/views/PracticeView.vue'),
    practiceVideo: () => import('@/brands/wellness3/views/PracticeVideoView.vue'),
    listen: () => import('@/brands/wellness3/views/ListenView.vue'),
    learn: () => import('@/brands/wellness3/views/learn/LearnView.vue'),
    article: () => import('@/brands/wellness3/views/learn/ArticleView.vue'),
    progress: () => import('@/brands/wellness3/views/ProgressView.vue'),
    profile: () => import('@/brands/wellness3/views/ProfileView.vue')
  }
}

const views = brandViews[brand] || brandViews.wellness

const routes = [
  // ─── Public ────────────────────────────────────────────
  {
    path: '/',
    name: 'landing',
    component: views.landing,
    meta: { public: true },
    // App: landing-ul de marketing (CTA-uri de abonare, quiz-float, preț) nu apare;
    // userul nelogat vede ecranul de start cu cele două intrări (cod / abonare prin store).
    ...(IS_APP ? { beforeEnter: () => ({ name: useAuthStore().isLoggedIn ? 'home' : 'app-welcome' }) } : {})
  },
  ...(IS_APP
    ? [
        {
          path: '/access-expired',
          name: 'access-expired',
          component: () => import('@/auth/AccessExpiredView.vue'),
          meta: { public: true }
        },
        {
          path: '/welcome',
          name: 'app-welcome',
          component: () => import('@/platform/views/AppWelcomeView.vue'),
          meta: { public: true, hideForAuth: true }
        },
        {
          path: '/consent',
          name: 'app-consent',
          component: () => import('@/platform/views/AppConsentView.vue'),
          meta: { public: true }
        },
        // API mobil (mobile-v1): actualizare obligatorie (426) și mentenanță (503).
        {
          path: '/update',
          name: 'app-update',
          component: () => import('@/platform/views/AppUpdateView.vue'),
          meta: { public: true, appStatus: true }
        },
        {
          path: '/maintenance',
          name: 'app-maintenance',
          component: () => import('@/platform/views/AppUpdateView.vue'),
          meta: { public: true, appStatus: true }
        },
        // Ștergerea contului (D5, D14): doar pe mobile-v1 (POST /mobile/v1/me/delete).
        {
          path: '/account/delete',
          name: 'app-delete-account',
          component: () => import('@/platform/views/AppDeleteAccountView.vue'),
          meta: { requiresAuth: true },
          beforeEnter: () => (window.RvdMobile?.account ? true : { name: 'profile' })
        },
        // Codul de acces (D11), pregătit pentru accesul cumpărat în store: doar cu features.storePurchase.
        {
          path: '/account/code',
          name: 'app-access-code',
          component: () => import('@/platform/views/AppAccessCodeView.vue'),
          meta: { requiresAuth: true },
          beforeEnter: () => (window.RvdMobile?.features?.storePurchase ? true : { name: 'profile' })
        }
      ]
    : []),
  {
    path: '/login',
    name: 'login',
    component: views.login,
    meta: { public: true, hideForAuth: true }
  },
  {
    // Deep auto-login: ro.calmasoul.com/dologin/123456 (or with a 2-letter
    // prefix, e.g. /dologin/RO123456 — the prefix is ignored). On failure the
    // view redirects to /login?error=invalid_code. Shared across brands.
    path: '/dologin/:code',
    name: 'dologin',
    component: () => import('@/auth/DoLoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/signup',
    name: 'signup',
    component: views.signup,
    meta: { public: true, hideForAuth: true },
    // Instances with an external registration URL (e.g. Harmonoria SK,
    // Calmasoul CZ) redirect here instead of rendering the internal signup.
    // Calmasoul GB appends the visit's traveler id as merchant reference (merchantRef.js).
    beforeEnter: () => {
      // App: abonarea nu se face în aplicație.
      if (IS_APP) return { name: 'login' }
      const url = getRegistrationUrl()
      if (url) {
        window.location.href = withMerchantRef(url)
        return false
      }
    }
  },
  {
    path: '/about',
    name: 'legal-about',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'about' }
  },
  {
    path: '/contact',
    name: 'legal-contact',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'contact' }
  },
  {
    path: '/faq',
    name: 'legal-faq',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'faq' }
  },
  {
    path: '/terms',
    name: 'legal-terms',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'terms' }
  },
  {
    path: '/privacy',
    name: 'legal-privacy',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'privacy' }
  },
  {
    path: '/cookies-policy',
    name: 'legal-cookies',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'cookies' }
  },
  {
    // Customer Care + complaints + refunds (Ofcom). Content from the backend
    // (store.customercare); only Calmasoul GB has one today.
    path: '/customer-care',
    name: 'legal-customer-care',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'customer_care' }
  },
  {
    path: '/unsubscription',
    name: 'legal-unsubscribe',
    component: () => import('@/legal/LegalPageView.vue'),
    meta: { public: true, legalKey: 'unsubscribe' }
  },
  {
    path: '/onboarding',
    name: 'onboarding',
    component: views.onboarding,
    meta: { public: true } // accessible before & after auth
  },

  // ─── Authenticated ──────────────────────────────────────
  {
    path: '/home',
    name: 'home',
    component: views.home,
    meta: { requiresAuth: true }
  },
  {
    path: '/explore',
    name: 'explore',
    component: views.explore,
    meta: { requiresAuth: true }
  },
  {
    path: '/session/:id',
    name: 'session',
    component: views.session,
    meta: { requiresAuth: true }
  },
  {
    path: '/breathing/:type',
    name: 'breathing',
    component: views.breathing,
    meta: { requiresAuth: true }
  },
  {
    path: '/practice',
    name: 'practice',
    component: views.practice,
    meta: { requiresAuth: true }
  },
  {
    path: '/practice/:id',
    name: 'practice-video',
    component: views.practiceVideo,
    meta: { requiresAuth: true }
  },
  ...(brand === 'wellness'
    ? []
    : [{
        path: '/listen',
        name: 'listen',
        component: views.listen,
        meta: { requiresAuth: true }
      }]),
  {
    path: '/learn',
    name: 'learn',
    component: views.learn,
    meta: { requiresAuth: true }
  },
  {
    path: '/learn/:slug',
    name: 'article',
    component: views.article,
    meta: { requiresAuth: true }
  },
  {
    path: '/progress',
    name: 'progress',
    component: views.progress,
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'profile',
    component: views.profile,
    meta: { requiresAuth: true }
  },

  // ─── Catch-all ──────────────────────────────────────────
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0, behavior: 'smooth' }
  }
})

// ─── Stale chunk recovery ───────────────────────────────
// After a redeploy, the browser may hold an old index.js that references
// chunk filenames which no longer exist. The dynamic import fails — reload
// to fetch the fresh asset manifest.
router.onError((error, to) => {
  const msg = error?.message || ''
  const isChunkError =
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('Importing a module script failed')
  if (isChunkError) {
    if (to?.fullPath) {
      window.location.href = to.fullPath
    } else {
      window.location.reload()
    }
  }
})

// ─── Global navigation guard ────────────────────────────
router.beforeEach((to) => {
  // Must use inside guard to avoid setup-time store access issues
  const auth = useAuthStore()

  // Redirect logged-in users away from login/signup
  if (to.meta.hideForAuth && auth.isLoggedIn) {
    return { name: 'home' }
  }

  // Redirect unauthenticated users to login
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
})

// ─── User-action logging: 603 page_view ─────────────────
// Fire a page_view for every navigation (legals included). Attach `product`
// only on product pages (:id is a numeric product id there). Fire-and-forget.
router.afterEach((to) => {
  const rawId = to.params?.id
  const product =
    PRODUCT_ROUTES.has(to.name) && /^\d+$/.test(String(rawId)) ? rawId : undefined
  api.logEvent({ event_type: 603, page: to.name || to.path, product })
})

export default router
