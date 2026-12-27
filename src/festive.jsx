// Yangi yil bezagi: 20-dekabrdan 10-yanvargacha o'zi yoqiladi, keyin o'zi o'chadi.
// Xodim o'chirib qo'yishi mumkin (localStorage: kadr_festive = off); harakatni kamaytirish sozlamasida qor yog'maydi.
import { useEffect, useRef, useState } from 'react'
import { Gift, Snowflake, X } from 'lucide-react'
import { orgName } from './labels'
import { t } from './i18n'

const KEY = 'kadr_festive'
const EVENT = 'festive-changed'

export function inSeason(d = new Date()) {
  const m = d.getMonth() + 1
  const day = d.getDate()
  return (m === 12 && day >= 20) || (m === 1 && day <= 10)
}

// Qaysi yil yakunlanmoqda: dekabrda — joriy, yanvarda — o'tgan yil
export function wrapYear(d = new Date()) {
  return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()
}

const readOn = () => {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'on') return true // sinov uchun: mavsumdan tashqarida ham
    return v !== 'off' && inSeason()
  } catch { return inSeason() }
}

export function useFestive() {
  const [on, setOn] = useState(readOn)
  useEffect(() => {
    const sync = () => setOn(readOn())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync) }
  }, [])
  return on
}

function setFestive(on) {
  try { localStorage.setItem(KEY, on ? (inSeason() ? '' : 'on') : 'off') } catch { /* private mode */ }
  window.dispatchEvent(new Event(EVENT))
}

// Topbar'dagi tugma: bezakni yoqish / o'chirish (faqat mavsumda ko'rinadi)
export function FestiveToggle() {
  const on = useFestive()
  if (!inSeason() && !on) return null
  return (
    <button type="button" className={`btn ghost icon festive-toggle ${on ? 'on' : ''}`} onClick={() => setFestive(!on)}
      title={on ? t("Bayram bezagini o'chirish") : t('Bayram bezagini yoqish')}
      aria-label={on ? t("Bayram bezagini o'chirish") : t('Bayram bezagini yoqish')} aria-pressed={on}>
      <Snowflake />
    </button>
  )
}

// Qor parchasi rasmi (olti qirrali kristall) — bir marta chiziladi, keyin faqat nusxalanadi
function crystal(size, variant) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const r = size / 2
  g.translate(r, r)
  g.strokeStyle = '#ffffff'
  g.lineCap = 'round'
  g.shadowColor = 'rgba(56, 140, 200, .85)'
  g.shadowBlur = size * 0.12
  g.lineWidth = Math.max(1.2, size * 0.055)
  const arm = r * 0.78
  for (let k = 0; k < 6; k++) {
    g.save()
    g.rotate((Math.PI / 3) * k)
    g.beginPath()
    g.moveTo(0, 0); g.lineTo(0, -arm)
    // shoxchalar
    const twigs = variant === 0 ? [[0.45, 0.28], [0.7, 0.2]] : variant === 1 ? [[0.55, 0.32]] : [[0.35, 0.18], [0.55, 0.24], [0.75, 0.16]]
    for (const [at, len] of twigs) {
      g.moveTo(0, -arm * at); g.lineTo(-arm * len, -arm * at - arm * len * 0.8)
      g.moveTo(0, -arm * at); g.lineTo(arm * len, -arm * at - arm * len * 0.8)
    }
    g.stroke()
    g.restore()
  }
  g.beginPath(); g.fillStyle = '#ffffff'; g.arc(0, 0, size * 0.07, 0, Math.PI * 2); g.fill()
  return c
}

// Mayda yumshoq qor donasi
function dot(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.45, 'rgba(225,240,252,.9)')
  grad.addColorStop(1, 'rgba(160,205,235,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

// Qor: kristallar + mayda donalar, chuqurlik (yaqini katta va tez), aylanish, chayqalish, yengil shamol.
// Bitta canvas; sahifa yashirin bo'lsa to'xtaydi; «harakatni kamaytirish» sozlamasida yog'maydi.
export function Snow() {
  const ref = useRef()
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current
    const ctx = c.getContext('2d')
    let w, h, raf
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight
      c.width = w * dpr; c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const sprites = [crystal(64, 0), crystal(64, 1), crystal(64, 2)]
    const soft = dot(32)
    const n = w < 700 ? 28 : 55
    const make = (top) => {
      const z = Math.random() // 0 — uzoq, 1 — yaqin
      const isCrystal = z > 0.45 && Math.random() < 0.75
      const size = isCrystal ? 10 + z * 18 : 3 + z * 5
      return {
        x: Math.random() * w, y: top ? -size - Math.random() * h * 0.3 : Math.random() * h,
        z, size, isCrystal, img: isCrystal ? sprites[Math.floor(Math.random() * 3)] : soft,
        v: 0.3 + z * 0.9 + Math.random() * 0.25, sway: 0.4 + Math.random() * 0.9, ph: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.012, o: 0.45 + z * 0.5,
      }
    }
    const flakes = Array.from({ length: n }, () => make(false)).sort((a, b) => a.z - b.z)
    let t = 0
    const tick = () => {
      t += 1
      ctx.clearRect(0, 0, w, h)
      const wind = Math.sin(t / 900) * 0.6 + Math.sin(t / 260) * 0.25 // sekin o'zgaradigan shamol
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.ph += 0.012
        f.y += f.v
        f.x += Math.sin(f.ph) * f.sway * 0.5 + wind * (0.4 + f.z)
        f.rot += f.vr
        if (f.y > h + f.size) { flakes[i] = make(true); continue }
        if (f.x > w + f.size) f.x = -f.size
        if (f.x < -f.size) f.x = w + f.size
        ctx.globalAlpha = f.o
        if (f.isCrystal) {
          ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot)
          ctx.drawImage(f.img, -f.size / 2, -f.size / 2, f.size, f.size)
          ctx.restore()
        } else {
          ctx.drawImage(f.img, f.x - f.size, f.y - f.size, f.size * 2, f.size * 2)
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(tick)
    }
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return <canvas ref={ref} className="snow" aria-hidden="true" />
}

// Logotipdagi Qorbobo qalpoqchasi (faqat bezak yoqilganda)
export function SantaHat() {
  const on = useFestive()
  if (!on) return null
  return (
    <svg className="santa-hat" viewBox="0 0 56 48" aria-hidden="true">
      <defs>
        <linearGradient id="hatRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f87171" />
          <stop offset=".55" stopColor="#dc2626" />
          <stop offset="1" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="hatFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe4ee" />
        </linearGradient>
        <radialGradient id="hatPom" cx=".38" cy=".35" r=".7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d5dee9" />
        </radialGradient>
      </defs>
      {/* qalpoq: yuqoriga ko'tarilib, uchi o'ngga egilib tushadi */}
      <path d="M7 35 C 8 20, 17 7, 31 5 C 41 4, 49 10, 50 21 C 50 25, 49 28, 47 30 C 45 24, 41 19, 36 19 C 31 20, 31 28, 36 35 Z" fill="url(#hatRed)" />
      <path d="M15 22 C 19 13, 26 9, 33 8" stroke="#fecaca" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".55" />
      {/* mo'yna hoshiya */}
      <rect x="3" y="31" width="38" height="11" rx="5.5" fill="url(#hatFur)" />
      <path d="M8 35.5 h4 M16 37 h4 M24 35.5 h4 M32 37 h3" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
      {/* popuk */}
      <circle cx="47.5" cy="32" r="6.5" fill="url(#hatPom)" />
    </svg>
  )
}

// Tepada iplarda osilib, sekin tebranib turadigan archa o'yinchoqlari (sharcha, yulduz, qor parchasi)
// [chapdan %, ip uzunligi px, turi, rangi, tebranish davri s]
const ORNAMENTS = [
  [4, 22, 'ball', '#dc2626', 3.4], [12, 40, 'star', '#fbbf24', 4.2], [21, 16, 'ball', '#0f766e', 3.8],
  [30, 34, 'flake', '#7dd3fc', 4.6], [40, 20, 'ball', '#fbbf24', 3.6], [50, 44, 'ball', '#dc2626', 4.4],
  [60, 18, 'star', '#fbbf24', 3.9], [70, 36, 'ball', '#94a3b8', 4.1],
]
function Ornament({ type, color, id }) {
  if (type === 'star') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24">
        <polygon points="12,1 15,8.5 23,9 17,14.5 19,23 12,18.5 5,23 7,14.5 1,9 9,8.5" fill={color} stroke="#d97706" strokeWidth=".8" />
        <polygon points="12,4 13.6,8.8 12,8.2" fill="#fff" opacity=".6" />
      </svg>
    )
  }
  if (type === 'flake') {
    return (
      <svg width="22" height="22" viewBox="-12 -12 24 24">
        {[0, 60, 120].map((r) => (
          <g key={r} transform={`rotate(${r})`} stroke={color} strokeWidth="1.6" strokeLinecap="round">
            <line x1="0" y1="-10" x2="0" y2="10" />
            <path d="M-3 -7 L0 -4 L3 -7 M-3 7 L0 4 L3 7" fill="none" />
          </g>
        ))}
      </svg>
    )
  }
  return (
    <svg width="22" height="26" viewBox="0 0 22 26">
      <defs>
        <radialGradient id={id} cx=".35" cy=".35" r=".75">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset=".3" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity=".8" />
        </radialGradient>
      </defs>
      <rect x="8" y="0" width="6" height="4" rx="1" fill="#cbd5e1" />
      <circle cx="11" cy="14.5" r="10" fill={`url(#${id})`} />
      <path d="M3 13 Q11 17 19 13" stroke="#fff" strokeWidth="1" fill="none" opacity=".45" />
    </svg>
  )
}

export function Garland() {
  return (
    <div className="ornaments" aria-hidden="true">
      {ORNAMENTS.map(([left, len, type, color, dur], i) => (
        <div key={i} className="orn" style={{ left: `${left}%`, '--dur': `${dur}s`, '--delay': `${-i * 0.7}s` }}>
          <span className="orn-thread" style={{ height: len }} />
          <Ornament type={type} color={color} id={`orn${i}`} />
        </div>
      ))}
    </div>
  )
}

// Hamma bezak birga (Layout'da)
export function FestiveLayer() {
  const on = useFestive()
  if (!on) return null
  return <><Snow /><Garland /></>
}

const WISHES = [
  "Yangi yilda xonadoningizga baraka, qalbingizga xotirjamlik tilaymiz! ✨",
  "Sog'lik, xotirjamlik va oilangizga baxt tilaymiz ❄️",
  "Yangi yil eng ezgu orzularingizni ro'yobga chiqarsin 🌟",
  "Bemorlar sog'ligi yo'lidagi mehnatingiz uchun rahmat! 💚",
  "Kelayotgan yil quvonchli kunlarga boy bo'lsin 🎄",
  "Yaqinlaringiz bilan iliq va shirin bayram o'tkazing ☕",
]

const FORTUNES = [
  "{year}-yilda sizni kutilmagan quvonchli xabar kutmoqda 📬",
  "Bu yil orzu qilgan sayohatingiz amalga oshadi ✈️",
  "Yangi yilda sog'lig'ingiz mustahkam, kayfiyatingiz doim a'lo bo'ladi 💪",
  "Sizni yaxshi do'stlar va iliq suhbatlar kutmoqda ☕",
  "{year} — oilangiz uchun eng baxtli yil bo'ladi 🏡",
  "Kutilmagan sovg'a sizni yaqin orada topadi 🎁",
  "Yangi yilda yangi bilim va yangi marralar sizniki 📚",
  "Siz yordam bergan bemorlar sizni duo qilib yuradi 💚",
  "{year}-yilda ko'nglingizdagi eng katta orzu ro'yobga chiqadi ⭐",
  "Bu yil sizga ko'proq dam olish va xotirjamlik nasib etadi 🌿",
  "Yangi yilda cho'ntagingiz to'la, dasturxoningiz to'kin bo'ladi 🍊",
  "Siz kulgan joyda doim bayram bo'ladi — {year} ham shunday o'tadi 😊",
]
const pick = (list, not) => {
  let x
  do { x = Math.floor(Math.random() * list.length) } while (list.length > 1 && x === not)
  return x
}

// Miltillovchi archa (SVG): chiroqlar navbatma-navbat yonadi, tepada yulduz porlaydi
const TREE_LIGHTS = [
  [60, 52, '#fbbf24'], [48, 66, '#ef4444'], [72, 70, '#38bdf8'],
  [40, 88, '#a855f7'], [60, 92, '#22c55e'], [82, 90, '#fbbf24'],
  [34, 112, '#38bdf8'], [52, 116, '#ef4444'], [70, 114, '#fbbf24'], [88, 112, '#a855f7'],
  [28, 136, '#22c55e'], [46, 140, '#fbbf24'], [64, 138, '#38bdf8'], [82, 140, '#ef4444'], [96, 134, '#22c55e'],
]
export function TwinkleTree() {
  return (
    <svg className="ny-tree" viewBox="0 0 120 170" aria-hidden="true">
      <defs>
        <linearGradient id="nyLeaf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <radialGradient id="nyGlow">
          <stop offset="0" stopColor="#fde68a" stopOpacity=".9" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="52" y="148" width="16" height="16" rx="3" fill="#92400e" />
      <polygon points="60,30 92,78 28,78" fill="url(#nyLeaf)" />
      <polygon points="60,54 102,110 18,110" fill="url(#nyLeaf)" />
      <polygon points="60,84 112,150 8,150" fill="url(#nyLeaf)" />
      <path d="M38 74 Q60 86 84 72 M28 104 Q60 120 94 102 M18 142 Q60 156 104 138" stroke="#fde68a" strokeWidth="1.6" fill="none" opacity=".55" />
      {TREE_LIGHTS.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="3.6" fill={c} className="ny-light" style={{ '--d': `${(i % 5) * 0.35}s`, '--c': c }} />
      ))}
      <circle cx="60" cy="24" r="16" fill="url(#nyGlow)" className="ny-star-glow" />
      <polygon className="ny-star" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1"
        points="60,10 63.5,19.5 73.5,19.8 65.6,26 68.4,35.6 60,30 51.6,35.6 54.4,26 46.5,19.8 56.5,19.5" />
    </svg>
  )
}

// Bosh sahifadagi tabrik: tilak + sovg'a + miltillovchi archa
export function NewYearCard({ user }) {
  const on = useFestive()
  const [now, setNow] = useState(() => new Date())
  const [wish] = useState(() => WISHES[Math.floor(Math.random() * WISHES.length)])
  const [open, setOpen] = useState(false)
  const year = wrapYear(now)

  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(id)
  }, [on])
  useEffect(() => {
    if (!on) return
    // birinchi kirishda bir marta o'zi ochiladi
    const seen = `kadr_gift_${year}`
    try {
      if (!localStorage.getItem(seen)) { localStorage.setItem(seen, '1'); setOpen(true) }
    } catch { /* private mode */ }
  }, [on, year])

  if (!on) return null
  const isDec = now.getMonth() === 11
  const name = user.first_name || user.username
  return (
    <>
      <div className="ny-card">
        <div className="ny-body">
          <h2>{isDec ? t('Yangi yil yaqinlashmoqda, {name}!', { name }) : t('Yangi yil muborak, {name}!', { name })}</h2>
          <p>{t(wish)}</p>
          <button type="button" className="btn ny-btn" onClick={() => setOpen(true)}>
            <Gift /> {t("Sovg'angizni oching")}
          </button>
        </div>
        <div className="ny-tree-wrap"><TwinkleTree /></div>
      </div>
      {open && <GiftModal name={name} year={year + 1} onClose={() => setOpen(false)} />}
    </>
  )
}

// Konfetti: bir martalik yengil portlash
export function Confetti() {
  const ref = useRef()
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current
    const ctx = c.getContext('2d')
    const w = (c.width = c.offsetWidth), h = (c.height = c.offsetHeight)
    const colors = ['#fbbf24', '#ef4444', '#22c55e', '#38bdf8', '#a855f7', '#fff']
    const bits = Array.from({ length: 110 }, () => ({
      x: w / 2, y: h * 0.42, vx: (Math.random() - 0.5) * 11, vy: -4 - Math.random() * 9,
      s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colors[Math.floor(Math.random() * colors.length)],
    }))
    let raf, frame = 0
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (const b of bits) {
        b.vy += 0.22; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r)
        ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2)
        ctx.restore()
      }
      if (++frame < 220) raf = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="gift-confetti" aria-hidden="true" />
}

// Yangi yil sovg'asi: quti → bosilganda ochiladi → tabrik va bashorat
export function GiftModal({ name, year, onClose }) {
  const [opened, setOpened] = useState(false)
  const [burst, setBurst] = useState(0)
  // har ochilganda yangi bashorat; oldingi safar chiqqani takrorlanmaydi
  const [f] = useState(() => {
    let last
    try { const v = localStorage.getItem('kadr_fortune'); if (v !== null) last = Number(v) } catch { /* private mode */ }
    const i = pick(FORTUNES, Number.isInteger(last) ? last : undefined)
    try { localStorage.setItem('kadr_fortune', String(i)) } catch { /* private mode */ }
    return i
  })

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const open = () => { setOpened(true); setBurst((b) => b + 1) }

  return (
    <div className="modal-back yw-back" onMouseDown={onClose}>
      <div className="yw gift" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("Yangi yil sovg'asi")}>
        {burst > 0 && <Confetti key={burst} />}
        <button type="button" className="yw-close" onClick={onClose} aria-label={t('Yopish')}><X /></button>
        {!opened ? (
          <div className="yw-slide">
            <button type="button" className="gift-box" onClick={open} aria-label={t('Ochish')}>🎁</button>
            <h2>{t("{name}, sizga Yangi yil sovg'asi bor!", { name })}</h2>
            <p>{t('Qutini bosing va oching')}</p>
            <button type="button" className="btn yw-next" onClick={open}><Gift /> {t('Ochish')}</button>
          </div>
        ) : (
          <div className="yw-slide">
            <div className="yw-emoji">🎄</div>
            {new Date().getMonth() === 11 ? (
              // bayramgacha — «muborak» emas, bayram oldi tabrigi
              <>
                <h2>{t('Kirib kelayotgan Yangi yil bilan, {name}!', { name })}</h2>
                <p>{t("Yangi yil arafasida sizga va oilangizga sog'lik, baxt va omad tilaymiz. Bir yil davomidagi mehnatingiz uchun katta rahmat!")}</p>
              </>
            ) : (
              <>
                <h2>{t('Yangi yil muborak, {name}!', { name })}</h2>
                <p>{t("Kirib kelgan yil sizga va oilangizga sog'lik, baxt va omad olib kelsin. Mehnatingiz uchun katta rahmat!")}</p>
              </>
            )}
            <div className="gift-fortune">
              <span className="yw-label">{t('Sizning {year}-yil bashoratingiz', { year })}</span>
              <b key={f}>{t(FORTUNES[f], { year })}</b>
            </div>
            <div className="gift-from">— {t('{org} jamoasi', { org: orgName() })}</div>
            <div className="gift-actions">
              <button type="button" className="btn yw-next" onClick={onClose}>{t('Rahmat!')} 🎉</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
