import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { dateKey, moods, recentScores, saveEntry, scoreLevel, scoreLevels, weekStart } from './tracker'
import type { Entry, Mood } from './tracker'
import { CheckInAnswers, WeeklyCheckIn } from './WeeklyCheckIn'
import './App.css'

const navigation = [
  { id: 'overview', label: 'บันทึก', icon: 'home' },
  { id: 'calendar', label: 'ปฏิทิน', icon: 'calendar' },
  { id: 'stats', label: 'สถิติ', icon: 'chart' },
  { id: 'profile', label: 'โปรไฟล์', icon: 'user' },
] as const

const icons = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  calendar: 'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1zm-1 5h18M8 3v4m8-4v4m-8 7h2m4 0h2m-8 3h2',
  chart: 'M4 4v16h16M8 15l4-4 3 2 5-6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  heart: 'M12 20S3 15 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 6-9 11-9 11Z',
  plus: 'M12 5v14M5 12h14',
  layers: 'M12 3 3 8l9 5 9-5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  pulse: 'M2 12h5l3-6 3.5 12 3-6H22',
  flag: 'M5 22V3m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0',
  sparkle: 'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10z',
  close: 'm6 6 12 12m0-12L6 18',
  prev: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
} as const

type View = (typeof navigation)[number]['id']
type Profile = { name: string; email: string; birthday: string; weight: string; height: string }
type ModalState = { type: 'entry' | 'weekly' | 'review'; date: string; weekly?: boolean } | { type: 'login' | 'register' | 'profile' }
type Store = { entries: Entry[]; profile: Profile; demoActive: boolean }

const emptyProfile: Profile = { name: '', email: '', birthday: '', weight: '', height: '' }
const emptyStore: Store = { entries: [], profile: emptyProfile, demoActive: false }
const storageKey = 'healthcare-mood-tracker-v1'
const fullDate = new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' })
const shortDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' })
const monthLabel = new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' })

function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>
}

function readStore(): Store {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved ? { ...emptyStore, ...JSON.parse(saved) } : emptyStore
  } catch {
    return emptyStore
  }
}

function parseDate(date: string) {
  return new Date(date + 'T12:00:00')
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onCancel={onClose}>
      <div className="dialog-head">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="ปิด" onClick={onClose}><Icon name="close" /></button>
      </div>
      {children}
    </dialog>
  )
}

function Summary({ entries }: { entries: Entry[] }) {
  const recent = entries[0]
  const level = scoreLevel(recent?.score ?? null)
  return (
    <section className="summary" aria-labelledby="summary-title">
      <h2 id="summary-title">สถิติของคุณ</h2>
      <div className="summary-grid">
        <article className="card stat">
          <span className="tile lilac"><Icon name="layers" /></span>
          <p>จำนวนการบันทึก</p>
          <strong>{entries.length}</strong>
        </article>
        <article className="card stat">
          <span className="tile rose"><Icon name="pulse" /></span>
          <p>คะแนนสุขภาพของคุณ <span className="info" title="คะแนนล่าสุดที่คุณให้ตัวเอง" aria-label="คะแนนล่าสุดที่คุณให้ตัวเอง">ⓘ</span></p>
          <strong>{recent?.score ?? 100}<small> / 100</small></strong>
          {!recent && <span className="stat-hint">ค่าเริ่มต้นก่อนบันทึก</span>}
        </article>
        <article className="card stat">
          <span className="tile mint"><Icon name="flag" /></span>
          <p>สุขภาพของคุณอยู่ในระดับสี <span className="info" title="เทียบคะแนนล่าสุดกับช่วงสีในกราฟ" aria-label="เทียบคะแนนล่าสุดกับช่วงสีในกราฟ">ⓘ</span></p>
          <strong className="level">{level && <span className={'dot ' + level.color} />}{level?.name ?? (recent ? 'ต่ำกว่า 40' : 'ไม่มีข้อมูล')}</strong>
        </article>
      </div>
    </section>
  )
}

function ScoreChart({ entries, today }: { entries: Entry[]; today: Date }) {
  const scores = recentScores(entries, today)
  const points = scores.flatMap(({ date, score }, index) => score === null ? [] : [{ date, score, x: index / 29 * 100, y: 100 - score }])
  const ticks = [0, 7, 14, 21, 29]

  return (
    <section className="card chart" aria-labelledby="chart-title">
      <div className="section-head">
        <div><h2 id="chart-title">กราฟแสดงสุขภาพ 30 วันล่าสุด</h2><p className="muted">คะแนนจากการประเมินตัวเอง</p></div>
        <span className="tile lilac"><Icon name="chart" /></span>
      </div>
      <div className="chart-body">
        <div className="y-labels" aria-hidden="true">{[100, 75, 50, 25, 0].map((score) => <span key={score}>{score}</span>)}</div>
        <div className="plot">
          <div className="gridlines" aria-hidden="true">{[100, 75, 50, 25, 0].map((score) => <span key={score} />)}</div>
          {points.length > 0 ? (
            <>
              <svg className="plot-line" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points={points.map(({ x, y }) => x + ',' + y).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              <ul className="plot-points" aria-label="คะแนนรายวัน">
                {points.map(({ date, score, x, y }) => <li key={date} style={{ left: x + '%', top: y + '%' }} title={fullDate.format(parseDate(date)) + ' · ' + score + ' คะแนน'} tabIndex={0}><span className="point-label">{shortDate.format(parseDate(date))} · {score} คะแนน</span></li>)}
              </ul>
            </>
          ) : <p className="chart-empty">ยังไม่มีข้อมูลในช่วงนี้</p>}
          <div className="x-labels" aria-hidden="true">
            {ticks.map((index) => <span key={index} style={{ left: index / 29 * 100 + '%' }}>{shortDate.format(parseDate(scores[index].date))}</span>)}
          </div>
        </div>
      </div>
      <ul className="legend">
        {scoreLevels.map(({ color, name, min, max, description }) => (
          <li key={color}><span className={'dot ' + color} /><span><strong>{name} {min}–{max} คะแนน</strong><br />{description}</span></li>
        ))}
      </ul>
    </section>
  )
}

function Calendar({ entries, today, onSelect }: { entries: Entry[]; today: Date; onSelect: (date: string) => void }) {
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const offset = (month.getDay() + 6) % 7
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const todayKey = dateKey(today)
  const byDate = new Map<string, Entry>()
  for (const entry of entries) {
    if (entry.answers || !byDate.has(entry.date)) byDate.set(entry.date, entry)
  }

  return (
    <section className="card calendar" aria-labelledby="calendar-title">
      <div className="section-head">
        <h2 id="calendar-title">{monthLabel.format(month)}</h2>
        <div className="actions">
          <button type="button" className="icon-button" aria-label="เดือนก่อนหน้า" onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}><Icon name="prev" /></button>
          <button type="button" className="icon-button" aria-label="เดือนถัดไป" onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}><Icon name="next" /></button>
        </div>
      </div>
      <div className="calendar-grid">
        {['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'].map((day) => <span className="weekday" key={day}>{day}</span>)}
        {Array.from({ length: offset }, (_, index) => <span key={'space-' + index} aria-hidden="true" />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = new Date(year, monthIndex, index + 1)
          const key = dateKey(day)
          const entry = byDate.get(key)
          return (
            <button key={key} type="button" className={'day' + (key === todayKey ? ' today' : '')} aria-current={key === todayKey ? 'date' : undefined}
              aria-label={fullDate.format(day) + (entry ? ' · ' + moods[entry.mood].label : '')}
              onClick={() => onSelect(key)} disabled={key > todayKey}>
              <span>{index + 1}</span>{entry && <span aria-hidden="true">{moods[entry.mood].emoji}</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function EntryForm({ date, entry, onReview }: { date: string; entry?: Entry; onReview: (entry: Entry) => void }) {
  const [score, setScore] = useState(entry?.score ?? 75)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onReview({ date, mood: data.get('mood') as Mood, score, note: String(data.get('note')).trim() })
  }

  return (
    <form className="form" onSubmit={submit}>
      <p className="muted">{fullDate.format(parseDate(date))}</p>
      <fieldset>
        <legend>วันนี้คุณรู้สึกอย่างไร?</legend>
        <div className="mood-options">
          {Object.entries(moods).map(([key, mood]) => (
            <label key={key}>
              <input type="radio" name="mood" value={key} defaultChecked={entry?.mood === key} required />
              <span className="mood-choice"><span aria-hidden="true">{mood.emoji}</span>{mood.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="score-field">คะแนนที่คุณให้ตัวเอง <output>{score} / 100</output>
        <input type="range" min="0" max="100" value={score} onChange={(event) => setScore(event.currentTarget.valueAsNumber)} />
      </label>
      <label>โน้ต <span className="muted">(ไม่บังคับ)</span><textarea name="note" rows={3} maxLength={600} placeholder="วันนี้มีอะไรที่อยากจดไว้ไหม?" defaultValue={entry?.note} /></label>
      <button className="button primary" type="submit">ตรวจสอบคำตอบ</button>
    </form>
  )
}

function EntryDetails({ entry }: { entry: Entry }) {
  return (
    <div className="entry-details">
      <p className="muted">{fullDate.format(parseDate(entry.date))}</p>
      <p><span aria-hidden="true">{moods[entry.mood].emoji}</span> {moods[entry.mood].label}</p>
      <p>คะแนนสุขภาพของคุณ <strong>{entry.score} / 100</strong></p>
      {entry.answers && <CheckInAnswers answers={entry.answers} />}
      {entry.note && <p className="entry-note">{entry.note}</p>}
    </div>
  )
}

function ProfileView({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const bmi = Number(profile.weight) > 0 && Number(profile.height) > 0
    ? (Number(profile.weight) / (Number(profile.height) / 100) ** 2).toFixed(1)
    : '—'

  return (
    <section className="card profile-card" aria-labelledby="profile-title">
      <div className="section-head">
        <div className="profile-identity"><span className="tile lilac"><Icon name="user" /></span><div>
          <h2 id="profile-title">{profile.name || 'name'}</h2><p className="muted">{profile.email || 'email'}</p>
        </div></div>
        <button type="button" className="button secondary" onClick={onEdit}>แก้ไขข้อมูลส่วนตัว</button>
      </div>
      <dl className="profile-grid">
        <div><dt>วันเกิด</dt><dd>{profile.birthday ? fullDate.format(parseDate(profile.birthday)) : '—'}</dd></div>
        <div><dt>น้ำหนัก + ส่วนสูง</dt><dd>{profile.weight ? profile.weight + ' กก.' : '—'} · {profile.height ? profile.height + ' ซม.' : '—'}</dd></div>
        <div><dt>BMI ของคุณ</dt><dd>{bmi}</dd></div>
      </dl>
    </section>
  )
}

function ProfileForm({ profile, today, onSave }: { profile: Profile; today: string; onSave: (profile: Profile) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSave({
      name: String(data.get('name')).trim(), email: String(data.get('email')).trim(),
      birthday: String(data.get('birthday')), weight: String(data.get('weight')), height: String(data.get('height')),
    })
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>ชื่อ<input name="name" maxLength={80} autoComplete="name" defaultValue={profile.name} /></label>
      <label>อีเมล<input name="email" type="email" autoComplete="email" defaultValue={profile.email} /></label>
      <label>วันเกิด<input name="birthday" type="date" max={today} defaultValue={profile.birthday} /></label>
      <div className="form-columns">
        <label>น้ำหนัก (กก.)<input name="weight" type="number" min="0.1" step="0.1" defaultValue={profile.weight} /></label>
        <label>ส่วนสูง (ซม.)<input name="height" type="number" min="0.1" step="0.1" defaultValue={profile.height} /></label>
      </div>
      <button type="submit" className="button primary">บันทึกข้อมูล</button>
    </form>
  )
}

function DemoForm({ mode, profile, onSwitch, onEnter }: {
  mode: 'login' | 'register'; profile: Profile; onSwitch: () => void; onEnter: (profile: Profile) => void
}) {
  const [error, setError] = useState('')
  const register = mode === 'register'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim()
    if (!register && (!profile.email || profile.email.toLowerCase() !== email.toLowerCase())) {
      setError('ไม่พบอีเมลนี้ในเบราว์เซอร์ ลองลงทะเบียนโปรไฟล์ทดลองก่อน')
      return
    }
    onEnter(register ? { ...profile, name: String(data.get('name')).trim(), email } : profile)
  }

  return (
    <form className="form" onSubmit={submit}>
      <p className="muted">โปรไฟล์ทดลองใช้บนเบราว์เซอร์นี้เท่านั้น โดยไม่ต้องใช้รหัสผ่าน</p>
      {register && <label>ชื่อ<input name="name" required maxLength={80} defaultValue={profile.name} /></label>}
      <label>อีเมล<input name="email" type="email" required placeholder="demo@example.com" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="button primary">{register ? 'ลงทะเบียน' : 'เข้าสู่ระบบ'}</button>
      <p className="switch-mode">{register ? 'มีบัญชีแล้ว?' : 'ยังไม่มีบัญชี?'} <button className="text-button" type="button" onClick={onSwitch}>{register ? 'เข้าสู่ระบบ' : 'ลงทะเบียน'}</button></p>
    </form>
  )
}

function App() {
  const [view, setView] = useState<View>('overview')
  const [store, setStore] = useState(readStore)
  const [modal, setModal] = useState<ModalState | null>(null)
  const [draft, setDraft] = useState<Entry | null>(null)
  const [notice, setNotice] = useState('')
  const today = new Date()
  const todayKey = dateKey(today)
  const { entries, profile, demoActive } = store
  const latest = entries[0]
  const monday = weekStart(todayKey)
  const sunday = parseDate(monday)
  sunday.setDate(sunday.getDate() + 6)
  const thisWeek = entries.find(({ date, answers }) => answers && weekStart(date) === monday)

  function persist(next: Store, message = '') {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setStore(next)
      setNotice(message)
    } catch {
      setNotice('บันทึกลงเบราว์เซอร์ไม่ได้ กรุณาตรวจการตั้งค่าพื้นที่จัดเก็บแล้วลองอีกครั้ง')
      return false
    }
    return true
  }

  function closeModal() {
    setModal(null)
    setDraft(null)
    setNotice('')
  }

  function openEntry(date: string, weekly?: boolean) {
    setNotice('')
    setDraft(null)
    const entry = entries.find((item) => item.date === date && (weekly === undefined || Boolean(item.answers) === weekly))
    setModal({ date, type: entry ? 'review' : 'entry', weekly: Boolean(entry?.answers) })
  }

  function openModal(next: ModalState) {
    setNotice('')
    setModal(next)
  }

  function navigate(next: View) {
    setView(next)
    setNotice('')
    window.scrollTo(0, 0)
  }

  const selectedEntry = modal && 'date' in modal
    ? entries.find(({ date, answers }) => date === modal.date && Boolean(answers) === Boolean(modal.weekly))
    : undefined
  const reviewEntry = draft ?? selectedEntry
  const otherEntry = !draft && selectedEntry && entries.find((entry) => entry.date === selectedEntry.date && Boolean(entry.answers) !== Boolean(selectedEntry.answers))

  function review(entry: Entry) {
    setDraft(entry)
    setModal({ type: 'review', date: entry.date, weekly: Boolean(entry.answers) })
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => navigate('overview')}>
          <span className="brand-icon"><Icon name="heart" size={24} /></span>
          <span>Mood Tracker<small>บันทึกอารมณ์รายสัปดาห์</small></span>
        </button>
        <nav aria-label="เมนูหลัก">
          {navigation.map(({ id, label, icon }) => <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon name={icon} /><span>{label}</span></button>)}
        </nav>
        <p className="storage-label"><span className="dot green" /> ข้อมูลบนเบราว์เซอร์นี้</p>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <p><Icon name="calendar" size={17} /> <time dateTime={todayKey}>{fullDate.format(today)}</time></p>
          <div className="actions">
            {demoActive ? <>
              <button type="button" className="button secondary" onClick={() => navigate('profile')}><Icon name="user" size={16} />{profile.name || 'โปรไฟล์'}</button>
              <button type="button" className="text-button" onClick={() => persist({ ...store, demoActive: false })}>ออกจากระบบ</button>
            </> : <>
              <button type="button" className="button secondary" onClick={() => openModal({ type: 'login' })}>เข้าสู่ระบบ</button>
              <button type="button" className="button primary" onClick={() => openModal({ type: 'register' })}>ลงทะเบียน</button>
            </>}
          </div>
        </header>

        <main className="content">
          {!modal && <div className="notice" role="status">{notice}</div>}
          {view === 'overview' && <>
            <section className="hero" aria-labelledby="page-title">
              <div className="hero-copy">
                <p className="hero-day"><Icon name="calendar" size={17} /> {shortDate.format(parseDate(monday))} – {shortDate.format(sunday)}</p>
                <h1 id="page-title">บันทึกอารมณ์รายสัปดาห์</h1>
                <p>ทบทวนอารมณ์และกิจวัตรของคุณผ่านคำถาม 20 ข้อ</p>
                <button type="button" className="button primary" onClick={() => {
                  if (thisWeek) openEntry(thisWeek.date, true)
                  else openModal({ type: 'weekly', date: todayKey, weekly: true })
                }}>
                  <Icon name={thisWeek ? 'calendar' : 'plus'} size={19} />{thisWeek ? 'ดูคำตอบสัปดาห์นี้' : 'เริ่มเช็กอินสัปดาห์นี้'}
                </button>
              </div>
              <div className="hero-art" aria-hidden="true">
                <span className="orbit orbit-outer" /><span className="orbit orbit-inner" />
                <span className="hero-face"><span className="eyes" /><span className="smile" /></span>
                <span className="art-sparkle"><Icon name="sparkle" size={33} /></span>
                <span className="art-sparkle small"><Icon name="sparkle" size={18} /></span>
                <span className="art-dot" />
              </div>
            </section>

            <Summary entries={entries} />
            <div className="dashboard-grid">
              <ScoreChart entries={entries} today={today} />
              <div className="dashboard-side">
                <section className="card recent" aria-labelledby="recent-title">
                  <div className="section-head"><h2 id="recent-title">บันทึกล่าสุด</h2><span className="tile mint"><Icon name="calendar" /></span></div>
                  {latest ? <button type="button" className="recent-entry" onClick={() => openEntry(latest.date, Boolean(latest.answers))}>
                    <span aria-hidden="true">{moods[latest.mood].emoji}</span><span><strong>{moods[latest.mood].label}</strong><small>{shortDate.format(parseDate(latest.date))}</small></span><strong>{latest.score}</strong>
                  </button> : <p className="muted">ยังไม่มีบันทึก</p>}
                  <button type="button" className="text-button" onClick={() => navigate('calendar')}>เปิดปฏิทิน</button>
                </section>
                <section className="card insights" aria-labelledby="insights-title">
                  <div className="section-head"><h2 id="insights-title">คำแนะนำจาก AI</h2><span className="tile lilac"><Icon name="sparkle" /></span></div>
                  <p className="muted">ฟีเจอร์นี้ยังไม่เปิดใช้งาน</p>
                </section>
              </div>
            </div>
          </>}
          {view === 'calendar' && <><h1 className="page-title">ปฏิทิน</h1><Calendar entries={entries} today={today} onSelect={openEntry} /></>}
          {view === 'stats' && <><h1 className="page-title">สถิติ</h1><Summary entries={entries} /><ScoreChart entries={entries} today={today} /></>}
          {view === 'profile' && <><h1 className="page-title">โปรไฟล์</h1><ProfileView profile={profile} onEdit={() => openModal({ type: 'profile' })} /></>}
        </main>
      </div>

      {modal && <Modal onClose={closeModal} title={{ entry: 'บันทึกอารมณ์รายวัน', weekly: 'เช็กอินประจำสัปดาห์', review: 'ตรวจสอบคำตอบ', profile: 'แก้ไขข้อมูลส่วนตัว', login: 'เข้าสู่ระบบ', register: 'ลงทะเบียน' }[modal.type]}>
        {notice && <p className="form-error" role="alert">{notice}</p>}
        {modal.type === 'entry' && <EntryForm date={modal.date} entry={draft ?? selectedEntry} onReview={review} />}
        {modal.type === 'weekly' && <WeeklyCheckIn date={modal.date} entry={draft ?? selectedEntry} onReview={review} />}
        {modal.type === 'review' && reviewEntry && <>
          <EntryDetails entry={reviewEntry} />
          {otherEntry && <button type="button" className="text-button" onClick={() => openEntry(otherEntry.date, Boolean(otherEntry.answers))}>{otherEntry.answers ? 'ดูเช็กอินประจำสัปดาห์' : 'ดูบันทึกรายวันของวันนี้'}</button>}
          <div className="actions dialog-actions">
            <button type="button" className="button secondary" onClick={() => setModal({ ...modal, type: modal.weekly ? 'weekly' : 'entry' })}>แก้ไขคำตอบ</button>
            <button type="button" className="button primary" onClick={() => {
              if (!draft) { closeModal(); return }
              if (persist({ ...store, entries: saveEntry(entries, draft) }, 'บันทึกอารมณ์แล้ว')) { setModal(null); setDraft(null) }
            }}>{draft ? 'บันทึกอารมณ์' : 'เสร็จสิ้น'}</button>
          </div>
        </>}
        {modal.type === 'profile' && <ProfileForm profile={profile} today={todayKey} onSave={(next) => {
          if (persist({ ...store, profile: next }, 'อัปเดตโปรไฟล์แล้ว')) setModal(null)
        }} />}
        {(modal.type === 'login' || modal.type === 'register') && <DemoForm key={modal.type} mode={modal.type} profile={profile}
          onSwitch={() => openModal({ type: modal.type === 'login' ? 'register' : 'login' })}
          onEnter={(next) => { if (persist({ ...store, profile: next, demoActive: true }, 'เปิดโปรไฟล์ทดลองแล้ว')) setModal(null) }} />}
      </Modal>}
    </div>
  )
}

export default App

