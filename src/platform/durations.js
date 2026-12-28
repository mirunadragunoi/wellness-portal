/**
 * Doar pe app (folosit numai în ramuri `if (IS_APP)`): duratele media în listele aplicației.
 *
 * API-ul nu trimite durata, deci clientul o citește din metadatele fiecărui fișier. Pe telefon asta
 * lăsa „0 min” în Explore: cele 16 video-uri (sute de MB fiecare) stăteau în coadă înaintea celor
 * 32 de sesiuni audio, la fiecare pornire. Aici: audio întâi și fiecare durată citită o singură dată.
 *
 * Fără importuri, ca să se poată testa cu `node --test` (durations.test.js).
 */
const KEY = 'app.mediaDurations'

function readCache(storage) {
  try {
    const v = JSON.parse(storage.getItem(KEY))
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

/**
 * Pregătește coada `{ p, url }` pe loc: duratele știute se pun direct pe produs și ies din coadă,
 * iar din rest audio-ul (type 6) trece înaintea video-ului. Cheia e URL-ul: alt fișier = altă citire.
 */
export function planDurationJobs(jobs, storage = globalThis.localStorage) {
  const known = readCache(storage)
  const rest = []
  for (const job of jobs) {
    const sec = Object.hasOwn(known, job.url) ? Number(known[job.url]) : 0
    if (sec > 0) job.p.duration = sec
    else rest.push(job)
  }
  const isAudio = (job) => Number(job.p.rawType) === 6
  jobs.splice(0, jobs.length, ...rest.filter(isAudio), ...rest.filter((job) => !isAudio(job)))
}

export function rememberDuration(url, sec, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify({ ...readCache(storage), [url]: sec }))
  } catch {
    /* fără storage: se citește din nou la următoarea pornire */
  }
}
