export const moods = {
  great: { label: 'ดีมาก', emoji: '😄' },
  good: { label: 'ดี', emoji: '🙂' },
  okay: { label: 'เฉย ๆ', emoji: '😐' },
  low: { label: 'ไม่ค่อยดี', emoji: '😕' },
  difficult: { label: 'เหนื่อยใจ', emoji: '😞' },
}

export type Mood = keyof typeof moods
export type Answer = 0 | 1 | 2 | 3 | 4

export type Entry = {
  date: string
  mood: Mood
  score: number
  note: string
  answers?: Answer[]
}

export const checkInQuestions = [
  'โดยรวมแล้ว สัปดาห์นี้คุณรู้สึกอย่างไร?',
  'คุณรู้สึกสดชื่นหลังตื่นนอนบ่อยแค่ไหน?',
  'คุณมีเวลาพักระหว่างวันบ่อยแค่ไหน?',
  'คุณมีแรงทำกิจกรรมที่ตั้งใจไว้บ่อยแค่ไหน?',
  'คุณมีสมาธิกับสิ่งที่กำลังทำบ่อยแค่ไหน?',
  'คุณรู้สึกว่าจัดการสิ่งที่ต้องทำได้บ่อยแค่ไหน?',
  'คุณได้ขยับร่างกายในแบบที่ชอบบ่อยแค่ไหน?',
  'คุณมีเวลาให้กิจกรรมที่ทำให้เพลิดเพลินบ่อยแค่ไหน?',
  'คุณหาเวลาทำอะไรช้า ๆ เพื่อผ่อนคลายได้บ่อยแค่ไหน?',
  'คุณรู้สึกผ่อนคลายเมื่อหมดวันบ่อยแค่ไหน?',
  'คุณมีโอกาสคุยกับคนที่ไว้ใจบ่อยแค่ไหน?',
  'คุณรู้สึกว่าคนรอบตัวรับฟังคุณบ่อยแค่ไหน?',
  'คุณรู้สึกสบายใจที่จะขอความช่วยเหลือบ่อยแค่ไหน?',
  'คุณมีเวลาอยู่กับตัวเองตามที่ต้องการบ่อยแค่ไหน?',
  'คุณสังเกตได้ว่าตัวเองกำลังรู้สึกอะไรบ่อยแค่ไหน?',
  'เมื่อมีเรื่องผิดแผน คุณกลับมาตั้งหลักได้บ่อยแค่ไหน?',
  'คุณพูดกับตัวเองอย่างใจดีบ่อยแค่ไหน?',
  'คุณรู้สึกพอใจกับสิ่งเล็ก ๆ ที่ทำสำเร็จบ่อยแค่ไหน?',
  'คุณมีช่วงเวลาที่ได้หัวเราะหรือยิ้มบ่อยแค่ไหน?',
  'คุณรู้สึกตั้งตารอสิ่งดี ๆ ในวันถัดไปบ่อยแค่ไหน?',
] as const

const moodByAnswer = ['difficult', 'low', 'okay', 'good', 'great'] as const
const frequencies = ['ไม่เลย', 'นาน ๆ ครั้ง', 'บางครั้ง', 'บ่อย', 'เกือบทุกวัน'] as const
export const answerValues = [0, 1, 2, 3, 4] as const

export function answerLabel(questionIndex: number, answer: Answer) {
  return questionIndex === 0 ? moods[moodByAnswer[answer]].label : frequencies[answer]
}

export function summarizeCheckIn(answers: Answer[]) {
  const total = answers.reduce<number>((sum, answer) => sum + answer, 0)
  return { score: Math.round(total / (checkInQuestions.length * 4) * 100), mood: moodByAnswer[answers[0]] }
}

export const scoreLevels = [
  { color: 'green', name: 'สีเขียว', min: 80, max: 100, description: 'สุขภาพดีมาก' },
  { color: 'yellow', name: 'สีเหลือง', min: 60, max: 79, description: 'สุขภาพปานกลาง' },
  { color: 'orange', name: 'สีส้ม', min: 40, max: 59, description: 'สุขภาพเริ่มเสี่ยง' },
]

export function scoreLevel(score: number | null) {
  if (score === null) return undefined
  return scoreLevels.find(({ min, max }) => score >= min && score <= max)
}

export function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function weekStart(date: string) {
  const day = new Date(date + 'T12:00:00')
  day.setDate(day.getDate() - (day.getDay() + 6) % 7)
  return dateKey(day)
}

export function saveEntry(entries: Entry[], entry: Entry) {
  const remaining = entries.filter((previous) => {
    if (entry.answers) return !previous.answers || weekStart(previous.date) !== weekStart(entry.date)
    return Boolean(previous.answers) || previous.date !== entry.date
  })

  return [...remaining, entry].sort((first, second) =>
    second.date.localeCompare(first.date) || Number(Boolean(second.answers)) - Number(Boolean(first.answers)))
}

export function recentScores(entries: Pick<Entry, 'date' | 'score' | 'answers'>[], today: Date) {
  const byDate = new Map<string, number>()
  for (const { date, score, answers } of entries) {
    if (answers || !byDate.has(date)) byDate.set(date, score)
  }

  return Array.from({ length: 30 }, (_, index) => {
    const date = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + index - 29))
    return { date, score: byDate.get(date) ?? null }
  })
}
