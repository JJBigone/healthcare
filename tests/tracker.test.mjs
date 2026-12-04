import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateKey, recentScores, saveEntry, scoreLevel, summarizeCheckIn, weekStart } from '../src/tracker.ts'

test('saving an entry twice for the same day replaces the first entry', () => {
  const first = { date: '2026-12-04', mood: 'okay', score: 60, note: '' }
  const second = { date: '2026-12-04', mood: 'good', score: 80, note: 'updated' }
  assert.deepEqual(saveEntry(saveEntry([], first), second), [second])
})

test('the 30-day chart preserves dates with no entry across a month boundary', () => {
  const entries = [
    { date: '2026-11-04', score: 81 },
    { date: '2026-11-05', score: 0 },
    { date: '2026-12-04', score: 79 },
    { date: '2026-12-05', score: 90 },
  ]
  const scores = recentScores(entries, new Date(2026, 11, 4))
  assert.equal(scores.length, 30)
  assert.deepEqual(scores[0], { date: '2026-11-05', score: 0 })
  assert.deepEqual(scores[1], { date: '2026-11-06', score: null })
  assert.deepEqual(scores[29], { date: '2026-12-04', score: 79 })
})

test('score bands match their inclusive limits and missing scores have no band', () => {
  const bands = [null, 0, 39, 40, 59, 60, 79, 80, 100].map((value) => scoreLevel(value)?.color)
  assert.deepEqual(bands, [undefined, undefined, undefined, 'orange', 'orange', 'yellow', 'yellow', 'green', 'green'])
})

test('entry dates use the local calendar day', () => {
  assert.equal(dateKey(new Date(2026, 0, 3, 23, 59)), '2026-01-03')
})

test('the week starts on Monday even when the week crosses into January', () => {
  assert.equal(weekStart('2027-01-03'), '2026-12-28')
  assert.equal(weekStart('2027-01-04'), '2027-01-04')
})

test('a weekly check-in derives its score from all 20 responses', () => {
  assert.deepEqual(summarizeCheckIn([4, ...Array(19).fill(2)]), { score: 53, mood: 'great' })
  assert.deepEqual(summarizeCheckIn(Array(20).fill(0)), { score: 0, mood: 'difficult' })
})

test('a new weekly check-in replaces that week and preserves older daily entries', () => {
  const daily = { date: '2026-12-04', mood: 'okay', score: 60, note: '' }
  const weekly = { date: '2026-12-02', mood: 'good', score: 80, note: '', answers: Array(20).fill(3) }
  const next = { ...weekly, date: '2026-12-04' }
  const following = { ...weekly, date: '2026-12-07' }
  const entries = [weekly, next, following].reduce(saveEntry, [daily])
  assert.deepEqual(entries, [following, next, daily])
  assert.equal(recentScores(entries, new Date(2026, 11, 4)).at(-1).score, 80)
})
