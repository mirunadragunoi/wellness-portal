/**
 * App: ce face ecranul de login cu o eroare de la /mobile/v1/auth/login (RvdMobile, `err.kind`).
 * Importat static din LoginView / DoLoginView, dar folosit doar în ramuri `if (IS_APP)`.
 *
 *  - `access_expired` → ecranul „Acces expirat” (fără link de plată);
 *  - restul → un mesaj (cheile `app.errors.*` din platform/locales; codul greșit = `auth.invalid_code`).
 *
 * `upgrade_required` / `maintenance` le tratează global platform/app.js (ecran dedicat).
 */
export function appLoginOutcome(err, t) {
  switch (err?.kind) {
    case 'access_expired':
      return { route: { name: 'access-expired' } }
    case 'invalid_code':
      return { message: t('auth.invalid_code') }
    case 'rate_limited': {
      const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds || 60) / 60))
      return { message: t('app.errors.rate_limited', { minutes }) }
    }
    case 'network':
      return { message: t('app.errors.network') }
    case 'maintenance':
      return { message: t('app.errors.maintenance') }
    case 'upgrade_required':
      return { route: { name: 'app-update' } }
    default:
      // legacy (/wellness/auth/login): orice eroare = cod greșit, ca pe site
      return { message: err?.kind ? t('app.errors.unknown') : t('auth.invalid_code') }
  }
}

/**
 * Mesajul afișat pe login după o delogare care nu a venit de la user (`?reason=`).
 * Motivele vin de la backend (`error.reason`, contract v1.3, B3), mapate de RvdMobile;
 * `session_revoked` = motiv necunoscut (backend mai vechi, token necunoscut).
 */
const SIGNED_OUT = {
  device_limit: 'app.errors.signed_out_device_limit',
  logout: 'app.errors.signed_out_logout',
  refresh_reuse: 'app.errors.signed_out_security',
  expired: 'app.errors.signed_out_expired',
  admin: 'app.errors.signed_out_admin',
  session_revoked: 'app.errors.session_revoked',
  deleted: 'app.errors.account_deleted'
}

export function appLoggedOutMessage(reason, t) {
  return SIGNED_OUT[reason] ? t(SIGNED_OUT[reason]) : ''
}
