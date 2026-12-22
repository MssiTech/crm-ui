// Kichik i18n: kalit — o'zbek (lotin) matnning o'zi. Lug'atda topilmasa matn o'zgarishsiz chiqadi.
// t('Arizalar'), t('Jami: {n} ta', { n: 5 }). Lug'at qiymati funksiya ham bo'lishi mumkin (rus ko'plik shakllari uchun).
import { createContext, useContext, useEffect, useState } from 'react'
import cyrl from './locales/cyrl'
import ru from './locales/ru'

export const LANGS = [
  { code: 'uz', short: 'UZ', label: "O'zbekcha" },
  { code: 'uz-Cyrl', short: 'ЎЗ', label: 'Ўзбекча' },
  { code: 'ru', short: 'RU', label: 'Русский' },
]
const DICTS = { 'uz-Cyrl': cyrl, ru }
const KEY = 'kadr_lang'

function initial() {
  const saved = localStorage.getItem(KEY)
  return LANGS.some((l) => l.code === saved) ? saved : 'uz'
}

let current = initial()
document.documentElement.lang = current

export const getLang = () => current

export function t(key, vars) {
  if (key == null) return ''
  const v = DICTS[current]?.[key]
  let s = typeof v === 'function' ? v(vars || {}) : v ?? key
  if (vars) {
    // {n:сотрудник|сотрудника|сотрудников} — ruscha ko'plik shakli
    s = String(s).replace(/\{(\w+):([^}]*)\}/g, (m, k, forms) => (k in vars ? plural(Number(vars[k]), ...forms.split('|')) : m))
    s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
  }
  return s
}

// Ruscha ko'plik: plural(5, 'день', 'дня', 'дней') -> 'дней'
export function plural(n, one, few = one, many = few) {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b === 1) return one
  if (b >= 2 && b <= 4) return few
  return many
}

// Obyekt qiymatlarini (matn yoki { label }) o'qilganda joriy tilga o'giradi
export function translated(obj) {
  return new Proxy(obj, {
    get(o, k) {
      const v = o[k]
      if (typeof v === 'string') return t(v)
      if (v && typeof v === 'object' && typeof v.label === 'string') return { ...v, label: t(v.label) }
      return v
    },
  })
}

const listeners = new Set()
export function setLang(code) {
  if (!LANGS.some((l) => l.code === code) || code === current) return
  current = code
  localStorage.setItem(KEY, code)
  document.documentElement.lang = code
  listeners.forEach((fn) => fn(code))
}

const I18nContext = createContext({ lang: current, setLang })

export function I18nProvider({ children }) {
  const [lang, setState] = useState(current)
  useEffect(() => {
    listeners.add(setState)
    return () => listeners.delete(setState)
  }, [])
  return <I18nContext.Provider value={{ lang, setLang }}>{children}</I18nContext.Provider>
}

export const useLang = () => useContext(I18nContext)
