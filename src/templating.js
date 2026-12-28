// Ariza matnini shablondan oldindan ko'rish uchun hosil qilish.
// Backenddagi applications/templating.py bilan bir xil qoidalar — ikkalasini birga o'zgartiring.
// Haqiqiy matnni backend yuborish paytida hosil qiladi va saqlaydi.

function fmt(d) {
  if (!d) return ''
  const [y, m, day] = String(d).slice(0, 10).split('-')
  return `${day}.${m}.${y}`
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr',
  'noyabr', 'dekabr']

// Kadr hali kiritmagan joy matnda bo'sh chiziq bo'lib turadi (qog'oz blankadagidek)
export const BLANK = '____________'

// 2026 yil 01 yanvar — shablonda "{sana_matn}dan" -> "2026 yil 01 yanvardan"
export function dateWords(d) {
  if (!d) return ''
  const [y, m, day] = String(d).slice(0, 10).split('-')
  return `${Number(y)} yil ${day} ${MONTHS[Number(m) - 1]}`
}

function monthWords(v) {
  if (!v) return ''
  const [y, m] = String(v).slice(0, 7).split('-')
  return MONTHS[Number(m) - 1] ? `${Number(y)} yil ${MONTHS[Number(m) - 1]}` : ''
}

// Qo'shimcha maydon qiymatining matndagi ko'rinishi
export function extraText(field, value) {
  if (value === undefined || value === null || value === '') return ''
  if (field.type === 'date') return dateWords(value)
  if (field.type === 'month') return monthWords(value)
  return String(value).trim()
}

// ARIZA -> "A R I Z A"; o'zbekcha SH, CH, NG va O', G' bitta harf
export function spaced(title) {
  const t = (title || 'ARIZA').toUpperCase()
  const out = []
  for (let i = 0; i < t.length;) {
    const two = t.slice(i, i + 2)
    if (['SH', 'CH', 'NG'].includes(two) || (two.length === 2 && "'ʻʼ’".includes(two[1]))) {
      out.push(two)
      i += 2
    } else {
      out.push(t[i])
      i += 1
    }
  }
  return out.filter((c) => c.trim()).join(' ')
}

function todayIso() {
  const t = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`
}

export function templateValues(user, { start_date, end_date, reason, extra } = {}, fields = []) {
  let kunlar = ''
  if (start_date && end_date && end_date >= start_date) {
    kunlar = String(Math.round((new Date(end_date) - new Date(start_date)) / 86400000) + 1)
  }
  const out = {
    fio: user.raw_full_name || user.full_name || user.username,
    lavozim: user.raw_position ?? user.position ?? '',
    bolim: user.raw_department_name ?? user.department_name ?? '',
    sana: fmt(start_date),
    sana_matn: dateWords(start_date),
    tugash_sana: fmt(end_date),
    tugash_sana_matn: dateWords(end_date),
    kunlar,
    sabab: (reason || '').trim(),
    bugun: fmt(todayIso()),
    ish_davri: BLANK,
    ariza_raqami: BLANK,
  }
  for (const f of fields || []) out[f.key] = extraText(f, extra?.[f.key])
  return out
}

// keepEmpty: to'ldirilmagan qiymatni {kalit} holida qoldiradi (oldindan ko'rishda ajratib ko'rsatiladi)
export function renderTemplate(template, values, keepEmpty = false) {
  let out = template || ''
  for (const [k, v] of Object.entries(values)) {
    if (keepEmpty && !v) continue
    out = out.split(`{${k}}`).join(v)
  }
  return out.trim()
}

export function capitalize(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : text
}

export function usesReason(type) {
  return !type?.body_template?.trim() || type.body_template.includes('{sabab}')
}

// Sana so'raladimi (masalan "ta'tilni ko'chirish"da sana yo'q — o'rniga oylar tanlanadi)
export function usesDate(type) {
  if (!type) return true
  const text = (type.body_template || '') + (type.header_template || '')
  return !type.body_template?.trim() || text.includes('{sana') || type.has_end_date
}
