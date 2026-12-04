# Healthy By Myself

แอปบันทึกสุขภาพรายสัปดาห์ เวอร์ชันนี้ใช้หน้าเว็บ รูป และ CSS จากโปรเจกต์เดิม โดยให้ React แสดงหน้าและ Vite สร้างไฟล์สำหรับแต่ละเส้นทาง การทำงานเดิมของแต่ละหน้าอยู่ใน public/legacy และเชื่อมผ่าน src/legacy/runtime.ts

## รันในเครื่อง

    npm ci
    npm run dev

ใช้เมนูหน้าแรกเพื่อกรอกข้อมูลและทำแบบสอบถามในโหมดผู้ใช้ชั่วคราว ข้อมูลในโหมดนี้เก็บบนเบราว์เซอร์ คำแนะนำและแชตมีคำตอบสำรองในเครื่อง

## เชื่อมบัญชีเดิม

เพิ่มค่าต่อไปนี้ใน .env.local แล้วเริ่ม Vite ใหม่

    VITE_SUPABASE_URL=https://your-project.supabase.co
    VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

ใช้ publishable key หรือ anon key สำหรับเบราว์เซอร์เท่านั้น ระบบบัญชีเดิมใช้ตาราง users, mood_entries และ weekly_checks ใน Supabase ให้เพิ่ม URL ของ reset-password.html ในรายการ Redirect URLs ของโปรเจกต์ Supabase เพื่อให้ลิงก์ตั้งรหัสผ่านใหม่กลับมาที่เว็บนี้ได้

## ตรวจสอบ

    node --test
    npm run build
    npm run preview

นำโฟลเดอร์ dist ขึ้นโฮสต์แบบ static ได้ ทุกหน้าเป็นไฟล์ HTML ที่เปิดได้โดยตรง
