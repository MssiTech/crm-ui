import { t, translated } from './i18n'

// Admin — AKT xodimi ham (murojaatlarni qabul qiladi)
export const isAkt = (user) => ['akt', 'admin'].includes(user?.role)
// Fayldan (AI) topshiriq yuklay oladi: rahbarlar va kotiba. Eski backendda maydon yo'q bo'lsa — rahbarlar
export const canImportTasks = (user) => user?.can_import_tasks ?? !!user?.can_assign_tasks

export const ROLES = translated({
  admin: 'Admin (AKT)',
  kadr: 'Kadr',
  bolim_boshligi: "Bo'lim boshlig'i",
  katta_hamshira: 'Katta hamshira',
  iqtisodchi: 'Bosh iqtisodchi',
  bosh_vrach: 'Bosh vrach',
  rahbar: "Rahbar (o'rinbosar)",
  akt: 'AKT xodimi',
  kotiba: 'Kotiba',
  xodim: 'Xodim',
})

// Funksiya — til almashganda yangi matn qaytishi uchun
export const orgName = () => t("Buxoro viloyat ko'p tarmoqli tibbiyot markazi")
export const orgShort = () => t('Tibbiyot markazi')
// Tizim (loyiha) nomi — tarjima qilinmaydi
export const APP_NAME = 'Mezon'

// --- Topshiriqlar ---
export const PRIORITIES = translated({
  oddiy: { label: 'Oddiy', tone: 'tone-blue' },
  muhim: { label: 'Muhim', tone: 'tone-amber' },
  shoshilinch: { label: 'Shoshilinch', tone: 'tone-red' },
})

export const RECURRENCES = translated({
  once: 'Bir martalik',
  daily: 'Har kuni',
  weekly: 'Har hafta',
  monthly: 'Har oy',
})

export const TASK_STATUSES = translated({
  yangi: { label: 'Yangi', cls: 'blue' },
  bajarilmoqda: { label: 'Bajarilmoqda', cls: 'violet' },
  bajarildi: { label: 'Tekshiruvda', cls: 'amber' },
  qaytarildi: { label: 'Qaytarildi', cls: 'red' },
  qabul_qilindi: { label: 'Qabul qilindi', cls: 'green' },
})

// --- AKT murojaatlari ---
export const TICKET_STATUSES = translated({
  yangi: { label: 'Yangi', cls: 'blue' },
  qabul_qilindi: { label: 'Qabul qilindi', cls: 'violet' },
  jarayonda: { label: 'Jarayonda', cls: 'amber' },
  hal_qilindi: { label: 'Hal qilindi', cls: 'teal' },
  yopildi: { label: 'Yopildi', cls: 'green' },
  bekor: { label: 'Bekor qilindi', cls: 'gray' },
})

export function relTime(d) {
  if (!d) return ''
  const diff = (Date.now() - new Date(d).getTime()) / 1000
  if (diff < 60) return t('hozirgina')
  if (diff < 3600) return t('{n} daqiqa oldin', { n: Math.floor(diff / 60) })
  if (diff < 86400) return t('{n} soat oldin', { n: Math.floor(diff / 3600) })
  return fmtDateTime(d)
}

// Muddatgacha qolgan vaqt: "2 kun qoldi" / "3 soat o'tdi"
// Ochiq ijro muddatiga 2 soat yoki kam qolgan (yoki o'tgan) — muddat qizil ko'rsatiladi
export const OPEN_TASK = ['yangi', 'bajarilmoqda', 'qaytarildi']
export function isDueHot(a) {
  return !!(a?.due_at && OPEN_TASK.includes(a.status) && new Date(a.due_at).getTime() - Date.now() <= 2 * 3600 * 1000)
}

export function dueText(d) {
  if (!d) return ''
  const diff = (new Date(d).getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  const v = abs < 3600 ? t('{n} daqiqa', { n: Math.max(1, Math.floor(abs / 60)) })
    : abs < 86400 ? t('{n} soat', { n: Math.floor(abs / 3600) }) : t('{n} kun', { n: Math.floor(abs / 86400) })
  return diff >= 0 ? t('{v} qoldi', { v }) : t("{v} o'tdi", { v })
}

export const STATUSES = translated({
  jarayonda: 'Jarayonda',
  qaytarilmoqda: 'Rad etildi (qaytarilmoqda)',
  qaytarildi: 'Qaytarildi',
  tasdiqlandi: 'Tasdiqlandi',
})

export const STAGES = translated({
  bolim_boshligi: "Bo'lim boshlig'ida",
  kadr: "Kadrlar bo'limida",
  iqtisodchi: 'Bosh iqtisodchida',
  bosh_vrach: 'Bosh vrachda',
  kadr_final: "Kadrlar bo'limida (yakunlash)",
  xodim: 'Xodimda (qaytarilgan)',
  done: 'Yakunlangan',
})

// Har bir amal uchun tugma matni va ko'rinishi
export const ACTIONS = translated({
  approve: { label: 'Tasdiqlash', kind: 'success', path: 'approve' },
  reject: { label: 'Rad etish', kind: 'danger', path: 'reject', needsComment: true },
  return_to_kadr: { label: 'Kadrga qaytarish', kind: 'warning', path: 'return-to-kadr' },
  return_to_employee: { label: 'Xodimga qaytarish', kind: 'warning', path: 'return-to-employee' },
  finalize: { label: 'Yakunlash', kind: 'success', path: 'finalize' },
  resubmit: { label: 'Tuzatib qayta yuborish', kind: 'primary', path: 'resubmit' },
})

export function fmtDate(d) {
  if (!d) return ''
  const [y, m, day] = d.slice(0, 10).split('-')
  return `${day}.${m}.${y}`
}

export function fmtDateTime(d) {
  if (!d) return ''
  const dt = new Date(d)
  const p = (n) => String(n).padStart(2, '0')
  return `${p(dt.getDate())}.${p(dt.getMonth() + 1)}.${dt.getFullYear()} ${p(dt.getHours())}:${p(dt.getMinutes())}`
}
