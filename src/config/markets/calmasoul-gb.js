/**
 * Calmasoul — United Kingdom (gb.calmasoul.com, also www/apex), launched via
 * Dynamic Mobile Billing (DMB), regulated by Ofcom.
 *
 * THE single place for everything GB-specific that is still to be completed.
 * The legal pages (terms, privacy, customer-care) are served from the database
 * with their placeholders kept LITERAL (texts validated for compliance, copied
 * exactly); they are filled here, at render time, together with the footer and
 * the price notice. An empty value leaves the placeholder visible as-is, so a
 * missing value stays obvious instead of disappearing.
 */

// STOP shortcode (DMB, 2026-11-10). The one place it is written: the price
// notice, the footer and the legal pages all read it through [SHORTCODE].
const SHORTCODE = '65065'

export default {
  placeholders: {
    // Customer Care line (2026-11-18), national form; international +44 330 533 0410.
    '[UK PHONE NUMBER]': '0330 533 0410',
    '[SHORTCODE]': SHORTCODE,
    // Effective date of the legal texts (terms, privacy, customer care, all v1.0), 2026-11-25.
    '[DATE]': '1 December 2026',
    '[ICO NUMBER]': 'ZC302053' // privacy policy footer (ICO registration, 2026-11-18)
    // The UK GDPR Article 27 representative (privacy policy §1) is no longer a
    // placeholder: since the 2026-11-25 policies the database text says "to be
    // appointed" (RVDPlatform scripts/db/gb_calmasoul_privacy_representative_20261125.sql).
    // Once appointed, its details are written into that text, not here.
  },

  // Brief §2.2 — exact wording, shown next to every subscribe button.
  priceNotice: '£4.50 per week until you text STOP to [SHORTCODE]. Charged to your mobile phone bill or deducted from your prepay credit.',
  eligibilityNotice: "For adults (18+). You must be the bill payer or have the bill payer's permission.",
  wellbeingNotice: 'Calmasoul is a wellbeing service. It is not a medical service and does not replace professional advice.',

  // Brief §2.3 — footer on every GB page.
  footerLines: [
    'Calmasoul is provided by DNA Mobile Content Ltd, 168 Triq San Kristofru, Valletta VLT 1467, Malta.',
    'Company number C 110955 · VAT MT31824004',
    'Customer Care: gbcs@cc-sms.com · [UK PHONE NUMBER] · Mon to Fri, 9:00 to 17:30 UK time',
    '£4.50 per week until you text STOP to [SHORTCODE].'
  ],
  // The four regulated pages, in the footer of every GB page. GB keeps the
  // unsubscribe out of it: stopping is by SMS to the shortcode above.
  footerLinks: ['terms', 'privacy', 'cookies', 'customer_care'],
  customerCareEmail: 'gbcs@cc-sms.com',

  // DMB-hosted payment page (live; preview = https://preview-pay-gb.calmasoul.com/).
  // Not live yet. Every subscribe CTA goes here through /signup.
  paymentUrl: 'https://pay-gb.calmasoul.com/',

  // Merchant reference (brief §2.8): the visit's traveler id `dtrv`, computed
  // like the landings (src/config/merchantRef.js), passed to the payment page
  // as `param` and returned by DMB as `merchantref` in every notification. The
  // URL parameter name and the maximum length (we need ~150 characters) are not
  // confirmed by DMB yet — the name changes here only.
  merchantRef: {
    param: 'merchantref'
  },

  // Extension point, NOT implemented: subscriber access after payment (DMB
  // redirect with a reference, tied to the `subscribe` notification). Waits for
  // the DMB documentation; until then subscribers log in with their access code.
  paymentReturn: null,

  dateFormat: 'DD/MM/YYYY',
  htmlLang: 'en-GB'
}
