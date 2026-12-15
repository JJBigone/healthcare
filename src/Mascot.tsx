import { useEffect, useRef, useState } from 'react'
import { hasLegacyChat } from './legacy/runtime'
import './Mascot.css'

const greetings: Record<string, string> = {
  index: 'หน้านี้คือจุดเริ่มต้น กดเริ่มแบบสอบถามเพื่อกรอกข้อมูลส่วนตัวและเช็กอินได้เลย',
  about: 'หน้านี้แนะนำเว็บไซต์ Healthy By Myself และแสดงช่องทางติดต่อ',
  register: 'กรอกข้อมูลส่วนตัวและเลือกขนาดข้อความ จากนั้นกดถัดไปเพื่อเข้าสู่แบบสอบถาม',
  notice: 'หน้านี้มีคำแนะนำก่อนทำแบบสอบถาม อ่านเสร็จแล้วกดปุ่มด้านล่างเพื่อเริ่มได้เลย',
  questions: 'เลือกคำตอบที่ตรงกับตัวเองแล้วกดข้อถัดไป ใช้แถบเลขข้อด้านบนเพื่อกลับไปทบทวนได้',
  'weekly-check': 'ตอบคำถามเกี่ยวกับสุขภาพในสัปดาห์นี้ทีละข้อ เมื่อทำเสร็จจะกลับไปที่บันทึก',
  login: 'กรอกชื่อผู้ใช้และรหัสผ่านเพื่อเข้าสู่ระบบ หรือกดลืมรหัสผ่านถ้าจำไม่ได้',
  signup: 'กรอกชื่อผู้ใช้ อีเมล และรหัสผ่านเพื่อสร้างบัญชี Healthy By Myself',
  'reset-password': 'กรอกรหัสผ่านใหม่และยืนยันอีกครั้งเพื่อเปลี่ยนรหัสผ่านของบัญชี',
}

const dashboardHelp: Record<string, string> = {
  recordTab: 'แท็บบันทึกใช้เริ่มเช็กอินสุขภาพประจำสัปดาห์',
  calendarTab: 'แท็บปฏิทินใช้ดูบันทึกย้อนหลังตามวันที่ ลองเลือกวันที่ที่มีบันทึกดูนะ',
  statsTab: 'แท็บสถิติรวมคะแนนสุขภาพ กราฟ และคำตอบที่บันทึกไว้',
  historyTab: 'แท็บโปรไฟล์ใช้ดูและแก้ไขข้อมูลส่วนตัวของคุณ',
}

function isVisible(id: string) {
  return Boolean(document.getElementById(id)?.getClientRects().length)
}

function describePage(page: string) {
  if (page === 'index' && isVisible('mainApp')) {
    if (isVisible('weeklyCheckModal')) return greetings['weekly-check']
    const activeTab = document.querySelector('#mainApp .tab-content.active')
    return dashboardHelp[activeTab?.id ?? ''] ?? dashboardHelp.recordTab
  }
  if (page === 'login' && isVisible('forgotPasswordForm')) return 'กรอกอีเมลของบัญชีเพื่อขอลิงก์ตั้งรหัสผ่านใหม่'
  if (page === 'login' && isVisible('emailSentSuccess')) return 'เปิดอีเมลเพื่อดูลิงก์ตั้งรหัสผ่านใหม่ได้เลย'
  if (page === 'reset-password' && isVisible('errorState')) return 'ลิงก์นี้ใช้ไม่ได้แล้ว กลับไปหน้าเข้าสู่ระบบเพื่อขอลิงก์ใหม่ได้'
  if (page === 'reset-password' && isVisible('successState')) return 'ตั้งรหัสผ่านใหม่เรียบร้อย กลับไปเข้าสู่ระบบได้เลย'
  return greetings[page] ?? greetings.index
}

export default function Mascot({ page }: { page: string }) {
  const greeting = greetings[page] ?? greetings.index
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState(greeting)
  const [reaction, setReaction] = useState(0)
  const [fieldReaction, setFieldReaction] = useState('')
  const mascotRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!fieldReaction) return
    const timeout = window.setTimeout(() => setFieldReaction(''), 2400)
    return () => window.clearTimeout(timeout)
  }, [fieldReaction, reaction])

  useEffect(() => {
    if (!open) return

    function closeOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !mascotRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', closeOnOutsidePress, true)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress, true)
  }, [open])

  useEffect(() => {
    function respond(event: Event) {
      if (!(event.target instanceof Element)) return
      let text: string
      if (event.target.closest('.choice-btn, .weekly-choice-btn, .daily-choice-btn')) {
        text = 'เลือกคำตอบแล้ว เปลี่ยนได้ก่อนกดถัดไปนะ'
      } else if (event.target.closest('.btn-start:not(:disabled)')) {
        text = 'เริ่มเช็กอินแล้ว เลือกคำตอบที่ตรงกับตัวเองได้เลย'
      } else if (event.target.closest('#nextBtn:not(:disabled), .weekly-next-btn:not(:disabled), .daily-next-btn:not(:disabled)')) {
        text = 'ค่อย ๆ ไปทีละข้อ เราอยู่เป็นเพื่อนนะ'
      } else if (event.target.closest('.tab')) {
        text = describePage(page)
      } else if (event.target.closest('.size-btn')) {
        text = 'เลือกขนาดตัวอักษรที่อ่านสบายได้เลย'
      } else if (event.target.closest('.question-nav-item')) {
        text = 'ใช้เลขข้อเพื่อกลับไปทบทวนคำตอบได้เลย'
      } else {
        return
      }
      setMessage(text)
      setFieldReaction(text)
      setReaction((value) => value + 1)
    }

    document.addEventListener('click', respond)
    return () => document.removeEventListener('click', respond)
  }, [page])

  useEffect(() => {
    function respondToField(event: Event) {
      const field = event.target
      if (!(field instanceof HTMLInputElement) && !(field instanceof HTMLSelectElement) &&
          !(field instanceof HTMLTextAreaElement)) return
      if (!field.closest('form, .modal-content') || field.closest('#chatModal')) return
      if (field instanceof HTMLInputElement &&
          ['button', 'hidden', 'submit', 'reset'].includes(field.type)) return

      const text = event.type === 'focusin'
        ? 'ค่อย ๆ กรอกได้เลยนะ'
        : field.validity.valid
          ? 'ไปต่อได้เลย น้องเมฆอยู่เป็นเพื่อน!'
          : 'ลองดูคำแนะนำของช่องนี้อีกทีนะ'
      setFieldReaction(text)
      setReaction((value) => value + 1)
    }

    document.addEventListener('focusin', respondToField)
    document.addEventListener('change', respondToField)
    return () => {
      document.removeEventListener('focusin', respondToField)
      document.removeEventListener('change', respondToField)
    }
  }, [])

  function reply(text: string) {
    setMessage(text)
    setReaction((value) => value + 1)
  }

  return (
    <aside ref={mascotRef} className="site-mascot" aria-label="น้องเมฆ" onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        event.currentTarget.querySelector('button')?.focus()
      }
    }}>
      <button className="mascot-toggle" type="button" aria-expanded={open} aria-controls="mascot-panel"
        aria-label={open ? 'ปิดกล่องน้องเมฆ' : 'คุยกับน้องเมฆ'} onClick={() => setOpen(!open)}>
        <span key={reaction} className={reaction ? 'mascot-cloud mascot-cloud-react' : 'mascot-cloud'} aria-hidden="true">
          <span className="mascot-face" />
        </span>
      </button>
      {fieldReaction && !open && <p className="mascot-field-reaction" aria-hidden="true">{fieldReaction}</p>}
      <div className="mascot-panel" id="mascot-panel" hidden={!open}>
        <strong>น้องเมฆ</strong>
        <p aria-live="polite">{message}</p>
        {fieldReaction && fieldReaction !== message && <p>{fieldReaction}</p>}
        <div className="mascot-actions">
          {hasLegacyChat(page) && (
            <button type="button" data-legacy-click="toggleChat()" onClick={() => setOpen(false)}>เปิดแชต</button>
          )}
          <button type="button" onClick={() => reply('แปะมือ! ☁️ ดีใจที่แวะมาหาเรานะ')}>แปะมือ</button>
          <button type="button" onClick={() => reply(describePage(page))}>หน้านี้ทำอะไร?</button>
        </div>
      </div>
    </aside>
  )
}
