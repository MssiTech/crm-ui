// Backend bilan ishlash: JWT tokenlar localStorage'da, access eskirsa refresh bilan yangilanadi.
import { getLang, t } from './i18n'

// API manzili .env dagi VITE_API_URL dan (bo'sh bo'lsa — shu sayt orqali /api, proksi).
// "192.168.1.10:8000/api" kabi http:// siz yozilsa ham ishlaydi.
function apiBase(v) {
  v = (v || '').trim().replace(/\/+$/, '')
  if (!v) return '/api'
  if (v.startsWith('/') || /^https?:\/\//i.test(v)) return v
  return `http://${v}`
}
const BASE = apiBase(import.meta.env.VITE_API_URL)
const ACCESS = 'kadr_access'
const REFRESH = 'kadr_refresh'

export const tokens = {
  get access() { return localStorage.getItem(ACCESS) },
  get refresh() { return localStorage.getItem(REFRESH) },
  set(access, refresh) {
    localStorage.setItem(ACCESS, access)
    if (refresh) localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  },
}

export class ApiError extends Error {
  constructor(status, data) {
    super(errorText(data) || t('Xatolik ({status})', { status }))
    this.status = status
    this.data = data
  }
}

// DRF xatolarini bitta o'qiladigan matnga aylantiradi
function errorText(data) {
  if (!data) return ''
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  return Object.entries(data)
    .map(([k, v]) => `${k === 'non_field_errors' ? '' : k + ': '}${Array.isArray(v) ? v.join(' ') : v}`)
    .join('\n')
}

// Backend fayl/rasm havolalarini "/api/task-files/1/download/" ko'rinishida beradi.
// VITE_API_URL to'liq manzil bo'lsa (".../api"), "/api" ikki marta qo'shilib 404 bo'lmasligi uchun olib tashlanadi.
function fullUrl(path) {
  if (/^https?:\/\//i.test(path) || path.startsWith(BASE)) return path
  return `${BASE}${path.startsWith('/api/') ? path.slice(4) : path}`
}

let refreshing = null
async function refreshAccess() {
  if (!tokens.refresh) return false
  refreshing ??= fetch(`${BASE}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (r) => {
      if (!r.ok) return false
      const d = await r.json()
      tokens.set(d.access, d.refresh)
      return true
    })
    .finally(() => { refreshing = null })
  return refreshing
}

let onUnauthorized = () => {}
export function setUnauthorizedHandler(fn) { onUnauthorized = fn }

async function raw(path, { method = 'GET', body, retry = true } = {}) {
  // Backend xabarlarni tanlangan tilda qaytaradi
  const headers = { 'Accept-Language': getLang() }
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (tokens.access) headers.Authorization = `Bearer ${tokens.access}`
  const url = fullUrl(path)
  const res = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })
  if (res.status === 401 && retry && tokens.refresh) {
    if (await refreshAccess()) return raw(path, { method, body, retry: false })
    tokens.clear()
    onUnauthorized()
  }
  return res
}

export async function api(path, opts) {
  const res = await raw(path, opts)
  const isJson = res.headers.get('content-type')?.includes('json')
  const data = isJson ? await res.json() : null
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

export const get = (p) => api(p)
export const post = (p, body = {}) => api(p, { method: 'POST', body })
export const patch = (p, body) => api(p, { method: 'PATCH', body })
export const del = (p) => api(p, { method: 'DELETE' })

// Fayl bilan yuborish: { title: '...', files: [File, ...], assignees: [1, 2] } -> multipart
export function upload(path, fields) {
  const fd = new FormData()
  Object.entries(fields).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return
    if (Array.isArray(v)) v.forEach((x) => fd.append(k, x))
    else fd.append(k, v)
  })
  return api(path, { method: 'POST', body: fd })
}

// Himoyalangan faylni (token bilan) yuklab olish; body berilsa — POST (fayl shu ma'lumotdan yasaladi)
export async function download(url, name, body) {
  const res = await raw(url, body === undefined ? undefined : { method: 'POST', body })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
  const href = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = href
  a.download = name || ''
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 5000)
}

// Himoyalangan rasmni ko'rsatish uchun blob URL
export async function blobUrl(url) {
  const res = await raw(url)
  if (!res.ok) throw new ApiError(res.status, null)
  return URL.createObjectURL(await res.blob())
}

export async function login(username, password) {
  const res = await fetch(`${BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data)
  tokens.set(data.access, data.refresh)
  return data.user
}

// PDF'ni token bilan yuklab, yangi oynada ochadi
export async function openPdf(id) {
  const w = window.open('', '_blank')
  const res = await raw(`/applications/${id}/pdf/`)
  if (!res.ok) {
    w?.close()
    throw new ApiError(res.status, await res.json().catch(() => null))
  }
  const url = URL.createObjectURL(await res.blob())
  if (w) w.location.href = url
  else window.location.href = url
}

export function qs(params) {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v) })
  const s = p.toString()
  return s ? `?${s}` : ''
}
