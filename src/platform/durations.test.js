// npm test  (node --test, fără dependențe)
import test from 'node:test'
import assert from 'node:assert/strict'
import { planDurationJobs, rememberDuration } from './durations.js'

function fakeStorage(initial = {}) {
  const m = new Map(Object.entries(initial))
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}
const job = (id, rawType) => ({ p: { id, rawType, duration: 0 }, url: `https://media.example/${id}` })
const ids = (jobs) => jobs.map((j) => j.p.id)

test('audio-ul trece înaintea video-ului, cu ordinea din catalog păstrată', () => {
  const jobs = [job(1030, 5), job(1031, 5), job(1808, 6), job(1053, 5), job(1809, 6)]
  planDurationJobs(jobs, fakeStorage())
  assert.deepEqual(ids(jobs), [1808, 1809, 1030, 1031, 1053])
})

test('o durată memorată se pune pe produs imediat și nu se mai citește', () => {
  const storage = fakeStorage()
  rememberDuration('https://media.example/1808', 677, storage)
  rememberDuration('https://media.example/1030', 1295, storage)
  const jobs = [job(1030, 5), job(1808, 6), job(1809, 6)]
  const [video, audio] = jobs.map((j) => j.p)
  planDurationJobs(jobs, storage)
  assert.equal(audio.duration, 677)
  assert.equal(video.duration, 1295)
  assert.deepEqual(ids(jobs), [1809])
})

test('alt URL pentru același produs = se citește din nou', () => {
  const storage = fakeStorage()
  rememberDuration('https://media.example/1823.aiff', 498, storage)
  const jobs = [job(1823, 6)]
  planDurationJobs(jobs, storage)
  assert.deepEqual(ids(jobs), [1823])
})

test('storage stricat sau indisponibil: coada rămâne întreagă, fără erori', () => {
  const broken = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } }
  for (const storage of [broken, fakeStorage({ 'app.mediaDurations': '{' }), fakeStorage({ 'app.mediaDurations': 'null' })]) {
    const jobs = [job(1808, 6)]
    planDurationJobs(jobs, storage)
    assert.deepEqual(ids(jobs), [1808])
  }
  assert.doesNotThrow(() => rememberDuration('u', 1, broken))
})
