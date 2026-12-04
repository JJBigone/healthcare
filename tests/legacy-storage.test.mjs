import assert from 'node:assert/strict'
import { test } from 'node:test'
import { migrateGuest } from '../src/legacy/storage.ts'

test('prior local entries and profile are available in the restored dashboard', () => {
  const guest = migrateGuest({ profile: { name: 'Demo', birthday: '2000-01-01' }, entries: [
    { date: '2026-12-04', mood: 'good', score: 75, note: 'daily' },
    { date: '2026-12-02', mood: 'okay', score: 50, note: 'weekly', answers: Array(20).fill(2) },
  ] })
  assert.equal(guest.nickname, 'Demo')
  assert.equal(guest.birthdate, '2000-01-01')
  assert.equal(guest.mood_entries.length, 2)
  assert.equal(guest.mood_entries[0].note, 'daily')
  assert.equal(guest.weekly_checks[0].health_score, 50)
  assert.equal(guest.weekly_checks[0].week_key, '2026-W49')
})

test('empty project storage leaves the restored landing page visible', () => {
  assert.equal(migrateGuest({ profile: {}, entries: [] }), null)
})
