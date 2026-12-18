// Admin — AKT xodimi ham (murojaatlarni qabul qiladi)
export const isAkt = (user) => ['akt', 'admin'].includes(user?.role)

export const ROLES = {
  admin: 'Admin (AKT)',
  kadr: 'Kadr',
  bolim_boshligi: "Bo'lim boshlig'i",
  katta_hamshira: 'Katta hamshira',
  iqtisodchi: 'Bosh iqtisodchi',
  bosh_vrach: 'Bosh vrach',
  rahbar: "Rahbar (o'rinbosar)",
  akt: 'AKT xodimi',
  xodim: 'Xodim',
}

export const ORG_NAME = "Buxoro viloyat ko'p tarmoqli tibbiyot markazi"
export const ORG_SHORT = 'Tibbiyot markazi'

// --- Topshiriqlar ---
export const PRIORITIES = {
  oddiy: { label: 'Oddiy', tone: 'tone-blue' },
  muhim: { label: 'Muhim', tone: 'tone-amber' },
  shoshilinch: { label: 'Shoshilinch', tone: 'tone-red' },
}

export const RECURRENCES = {
  once: 'Bir martalik',
  daily: 'Har kuni',
  weekly: 'Har hafta',
  monthly: 'Har oy',
}

export const TASK_STATUSES = {
  yangi: { label: 'Yangi', cls: 'blue' },
  bajarilmoqda: { label: 'Bajarilmoqda', cls: 'violet' },
  bajarildi: { label: 'Tekshiruvda', cls: 'amber' },
  qaytarildi: { label: 'Qaytarildi', cls: 'red' },
  qabul_qilindi: { label: 'Qabul qilindi', cls: 'green' },
}

// --- AKT murojaatlari ---
export const TICKET_STATUSES = {
  yangi: { label: 'Yangi', cls: 'blue' },
  qabul_qilindi: { label: 'Qabul qilindi', cls: 'violet' },
  jarayonda: { label: 'Jarayonda', cls: 'amber' },
  hal_qilindi: { label: 'Hal qilindi', cls: 'teal' },
  yopildi: { label: 'Yopildi', cls: 'green' },
  bekor: { label: 'Bekor qilindi', cls: 'gray' },
}

export function relTime(d) {
  if (!d) return ''
  const diff = (Date.now() - new Date(d).getTime()) / 1000
  if (diff < 60) return 'hozirgina'
  if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`
  return fmtDateTime(d)
}

// Muddatgacha qolgan vaqt: "2 kun qoldi" / "3 soat o'tdi"
export function dueText(d) {
  if (!d) return ''
  const diff = (new Date(d).getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  const v = abs < 3600 ? `${Math.max(1, Math.floor(abs / 60))} daqiqa` : abs < 86400 ? `${Math.floor(abs / 3600)} soat` : `${Math.floor(abs / 86400)} kun`
  return diff >= 0 ? `${v} qoldi` : `${v} o'tdi`
}

export const STATUSES = {
  jarayonda: 'Jarayonda',
  qaytarilmoqda: 'Rad etildi (qaytarilmoqda)',
  qaytarildi: 'Qaytarildi',
  tasdiqlandi: 'Tasdiqlandi',
}

export const STAGES = {
  bolim_boshligi: "Bo'lim boshlig'ida",
  kadr: "Kadrlar bo'limida",
  iqtisodchi: 'Bosh iqtisodchida',
  bosh_vrach: 'Bosh vrachda',
  kadr_final: "Kadrlar bo'limida (yakunlash)",
  xodim: 'Xodimda (qaytarilgan)',
  done: 'Yakunlangan',
}

// Har bir amal uchun tugma matni va ko'rinishi
export const ACTIONS = {
  approve: { label: 'Tasdiqlash', kind: 'success', path: 'approve' },
  reject: { label: 'Rad etish', kind: 'danger', path: 'reject', needsComment: true },
  return_to_kadr: { label: 'Kadrga qaytarish', kind: 'warning', path: 'return-to-kadr' },
  return_to_employee: { label: 'Xodimga qaytarish', kind: 'warning', path: 'return-to-employee' },
  finalize: { label: 'Yakunlash', kind: 'success', path: 'finalize' },
  resubmit: { label: 'Tuzatib qayta yuborish', kind: 'primary', path: 'resubmit' },
}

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
