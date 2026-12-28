/**
 * Numbers with a unit, weekdays and dates in the current UI language.
 *
 * Counted units go through plural messages (common.minutes_n, common.days_n…):
 * Arabic needs one / two / few (3–10) / many forms, see arabicPlural() in
 * i18n/index.js, and puts the unit on the other side of the number in RTL.
 * Never build "5 min" as `${n} ${t('explore.min')}`.
 *
 * Helpers read the global i18n locale, so templates that call them re-render
 * when the visitor switches language.
 */
import dayjs from 'dayjs'
import { i18n } from '@/i18n'
import { intlLocale } from '@/utils/i18nLabels'
import { IS_APP } from '@/config/platform'

function t(...args) {
  return i18n.global.t(...args)
}

function locale() {
  return i18n.global.locale.value
}

function count(n) {
  const v = Math.round(Number(n) || 0)
  return v < 0 ? 0 : v
}

/** "5 min" · "5 دقائق" */
export function minutesLabel(minutes) {
  const n = count(minutes)
  return t('common.minutes_n', { n }, n)
}

/** Duration in seconds shown as whole minutes. */
export function minutesFromSeconds(seconds) {
  // App: 0 = the length is not known yet (or cannot be read), not a 0-minute session.
  if (IS_APP && !(Number(seconds) > 0)) return '—'
  return minutesLabel((Number(seconds) || 0) / 60)
}

/** "5 days" · "5 أيام" */
export function daysLabel(days) {
  const n = count(days)
  return t('common.days_n', { n }, n)
}

/** Compact streak value: "5d" · "5 أيام" */
export function daysShortLabel(days) {
  const n = count(days)
  return t('common.days_short', { n }, n)
}

/** Total listening time: "1h 20m" / "20m" · "1 س 20 د" / "20 د" */
export function totalTimeLabel(totalSeconds) {
  const total = Math.max(0, Number(totalSeconds) || 0)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  return h > 0 ? t('common.time_hm', { h, m }) : t('common.time_m', { m })
}

/**
 * Weekday name for a date. English keeps the dayjs labels the portal always
 * had ('dd' = "Su", 'ddd' = "Sun"); other languages use Intl, since dayjs has
 * no locale loaded. `style`: 'narrow' (one letter, streak dots) or 'short'.
 */
export function weekdayLabel(date, style = 'short') {
  const loc = locale()
  if (loc === 'en') return dayjs(date).format(style === 'narrow' ? 'dd' : 'ddd')
  return new Intl.DateTimeFormat(intlLocale(loc), { weekday: style }).format(dayjs(date).toDate())
}

/** "Mon, 14:05" in the UI language (recent sessions). */
export function weekdayTimeLabel(date) {
  const loc = locale()
  if (loc === 'en') return dayjs(date).format('ddd, HH:mm')
  return new Intl.DateTimeFormat(intlLocale(loc), {
    weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(dayjs(date).toDate())
}

/** Long date ("December 22, 2026" · "22 ديسمبر 2026"). */
export function longDateLabel(date) {
  const loc = locale()
  if (loc === 'en') return dayjs(date).format('MMMM D, YYYY')
  return new Intl.DateTimeFormat(intlLocale(loc), { day: 'numeric', month: 'long', year: 'numeric' })
    .format(dayjs(date).toDate())
}
