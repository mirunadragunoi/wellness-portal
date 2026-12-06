import { defineStore } from 'pinia'
import { api } from '@/services/api'
import { IS_APP, native } from '@/config/platform'

/**
 * Țara din răspunsul de login, ca ISO alpha-2. Azi /wellness/auth/login întoarce
 * `country` = id-ul numeric din billing.country (ISO-ul se calculează în SQL, dar nu
 * e trimis). Până îl adaugă backend-ul (rvd-mobile-portals/docs/api/mobile-api-v1.md,
 * lotul A), RvdMobile.context.normalizeLoginCountry mapează temporar id → ISO.
 */
function loginCountryIso(data) {
  const raw = data?.country_iso || data?.country_iso_code || data?.country
  const normalize = native()?.context?.normalizeLoginCountry
  if (normalize) return normalize(raw)
  return typeof raw === 'string' && /^[A-Za-z]{2}$/.test(raw) ? raw.toUpperCase() : ''
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    isLoggedIn: false,
    accessCode: null,
    portal: null
  }),

  actions: {
    async login(accessCode) {
      const code = accessCode.toUpperCase().trim()
      // App pe API-ul mobil (api.mode = mobile-v1): /mobile/v1/auth/login, tokenurile în
      // Keystore / Keychain (RvdMobile). Erorile vin cu `kind` (invalid_code, access_expired…).
      const rvd = IS_APP ? native() : null
      if (rvd?.auth?.mode === 'mobile-v1') {
        const r = await rvd.auth.login(code)
        const stored = await rvd.session.load()
        this.accessCode = stored?.accessCode || code
        this.portal = rvd.config.portalName
        this.isLoggedIn = true
        return { portal: this.portal, country: r.market?.country, profile: r.user?.profile || null }
      }
      const data = await api.login(code)
      this.accessCode = code
      this.portal = data.portal
      this.isLoggedIn = true
      // App: copia de încredere a sesiunii stă în Keystore/Keychain, nu doar în localStorage.
      if (IS_APP) {
        native()?.session.save({ accessCode: code, country: loginCountryIso(data), savedAt: new Date().toISOString() })
          .catch(e => console.error('[app] session.save', e))
      }
      return data // { portal, country, profile }
    },

    logout() {
      this.$reset()
      if (IS_APP) {
        const rvd = native()
        // mobile-v1: POST /auth/logout + push/unregister; legacy: doar sesiunea locală.
        if (rvd?.auth?.mode === 'mobile-v1') rvd.auth.logout().catch(() => {})
        else rvd?.session.clear().catch(() => {})
      }
    },

    /** App: sesiunea a fost închisă din afară (refresh respins, cont șters): doar starea locală. */
    clearLocal() {
      this.$reset()
    }
  },

  persist: true
})
