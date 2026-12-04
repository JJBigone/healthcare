import { checkInQuestions, answerLabel } from '../tracker.ts'
import type { Entry } from '../tracker.ts'

type PreviousBrowserData = {
  profile: { name?: string; birthday?: string; weight?: string; height?: string }
  entries: Entry[]
}

const moods = {
  great: ['blue', 'สุขมาก'], good: ['green', 'ดี'], okay: ['yellow', 'ปกติ'],
  low: ['orange', 'เหนื่อย'], difficult: ['red', 'เครียด'],
} as const

function legacyWeek(date: string) {
  const day = new Date(date + 'T12:00:00')
  day.setDate(day.getDate() - (day.getDay() + 6) % 7)
  const firstDay = day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0')
  const thursday = new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate() + 3))
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1)
  const number = Math.ceil(((thursday.valueOf() - yearStart) / 86400000 + 1) / 7)
  return { key: day.getFullYear() + '-W' + String(number).padStart(2, '0'), firstDay }
}

export function migrateGuest({ profile, entries }: PreviousBrowserData) {
  if (!entries.length && !profile.name) return null

  return {
    id: 'migrated-guest', nickname: profile.name || 'ผู้ใช้ชั่วคราว', birthdate: profile.birthday || null,
    weight: Number(profile.weight) || null, height: Number(profile.height) || null, health_score: entries[0]?.score ?? 100,
    mood_entries: entries.map((entry) => ({
      date: entry.answers ? legacyWeek(entry.date).firstDay : entry.date,
      mood: moods[entry.mood][0], mood_name: moods[entry.mood][1], note: entry.note,
      health_score: entry.score,
    })),
    weekly_checks: entries.flatMap((entry) => entry.answers ? [{
      week_key: legacyWeek(entry.date).key, health_score: entry.score, check_date: entry.date,
      answers: entry.answers.map((answer, index) => ({
        questionId: index + 1, questionText: checkInQuestions[index], choiceText: answerLabel(index, answer), score: answer * 2.5,
      })),
    }] : []),
  }
}

export function restorePreviousBrowserData() {
  try {
    if (localStorage.getItem('guest_user_data') || localStorage.getItem('healthcare-legacy-migrated')) return
    const previous = localStorage.getItem('healthcare-mood-tracker-v1')
    if (!previous) return
    const guest = migrateGuest(JSON.parse(previous))
    if (!guest) return
    localStorage.setItem('guest_user_data', JSON.stringify(guest))
    localStorage.setItem('guestMode', 'true')
    localStorage.setItem('healthcare-legacy-migrated', 'true')
  } catch {
    // The restored landing page still works if the old data is unavailable.
  }
}
