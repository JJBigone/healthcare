import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { answerLabel, answerValues, checkInQuestions, summarizeCheckIn } from './tracker'
import type { Answer, Entry } from './tracker'

export function WeeklyCheckIn({ date, entry, onReview }: { date: string; entry?: Entry; onReview: (entry: Entry) => void }) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<(Answer | undefined)[]>(entry?.answers ?? [])
  const [note, setNote] = useState(entry?.note ?? '')
  const heading = useRef<HTMLLegendElement>(null)
  const last = index === checkInQuestions.length - 1

  useEffect(() => {
    heading.current?.focus()
  }, [index])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (answers[index] === undefined) return

    if (!last) {
      setIndex(index + 1)
      return
    }

    const completed = answers.filter((answer) => answer !== undefined)
    if (completed.length === checkInQuestions.length) {
      onReview({ date, note: note.trim(), answers: completed, ...summarizeCheckIn(completed) })
    }
  }

  return (
    <form className="form weekly-form" onSubmit={handleSubmit}>
      <p className="muted">ทบทวนความรู้สึกและกิจวัตรในช่วง 7 วันที่ผ่านมา</p>
      <div className="weekly-progress">
        <label htmlFor="weekly-progress">คำถาม {index + 1} / {checkInQuestions.length}</label>
        <progress id="weekly-progress" value={index + 1} max={checkInQuestions.length} />
      </div>
      <fieldset>
        <legend ref={heading} tabIndex={-1}>{checkInQuestions[index]}</legend>
        <div className="weekly-options">
          {answerValues.map((answer) => (
            <label key={answer}>
              <input type="radio" name="answer" value={answer} checked={answers[index] === answer} onChange={() => {
                const next = [...answers]
                next[index] = answer
                setAnswers(next)
              }} />
              <span>{answerLabel(index, answer)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {last && <label>โน้ต <span className="muted">(ไม่บังคับ)</span><textarea rows={2} maxLength={600} value={note} onChange={(event) => setNote(event.currentTarget.value)} /></label>}
      <div className="actions weekly-actions">
        {index > 0 && <button type="button" className="button secondary" onClick={() => setIndex(index - 1)}>ก่อนหน้า</button>}
        <button type="submit" className="button primary" disabled={answers[index] === undefined}>{last ? 'ตรวจสอบคำตอบ' : 'ถัดไป'}</button>
      </div>
    </form>
  )
}

export function CheckInAnswers({ answers }: { answers: Answer[] }) {
  return (
    <details className="weekly-review">
      <summary>ดูคำตอบทั้ง {checkInQuestions.length} ข้อ</summary>
      <ol>{checkInQuestions.map((question, index) => (
        <li key={question}><span>{question}</span><strong>{answerLabel(index, answers[index])}</strong></li>
      ))}</ol>
    </details>
  )
}
