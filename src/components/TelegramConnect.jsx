import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, CircleCheck, ExternalLink, LoaderCircle, Send, Unlink, X } from 'lucide-react'
import { del, get } from '../api'
import { Confirm } from './Modal'

// Telegram botga ulanish: shaxsiy havola (t.me/<bot>?start=<token>) — bosilganda hisob botga ulanadi.
// variant: 'card' (profil) | 'banner' (bosh sahifa, faqat ulanmagan bo'lsa)
export default function TelegramConnect({ variant = 'card' }) {
  const [d, setD] = useState(null)
  const [waiting, setWaiting] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('tg_banner_hidden') === '1')
  const timer = useRef()

  const load = useCallback(() => get('/auth/telegram/').then((x) => { setD(x); return x }).catch(() => null), [])
  useEffect(() => { load() }, [load])
  useEffect(() => () => clearInterval(timer.current), [])

  // Havola bosilgach, ulanishni kutib holatni tekshirib turamiz (2 daqiqagacha)
  const startWaiting = () => {
    setWaiting(true)
    clearInterval(timer.current)
    let n = 0
    timer.current = setInterval(async () => {
      n += 1
      const x = await load()
      if (x?.linked || n > 40) {
        clearInterval(timer.current)
        setWaiting(false)
      }
    }, 3000)
  }

  const unlink = async () => {
    setConfirm(false)
    setD(await del('/auth/telegram/').then(() => ({ ...d, linked: false })))
  }

  if (!d || !d.bot_username) return null
  if (variant === 'banner' && (d.linked || hidden)) return null

  const handle = `@${d.bot_username}`

  if (variant === 'banner') {
    return (
      <div className="tg-banner">
        <div className="tg-logo"><Send /></div>
        <div className="tg-text">
          <b>Telegram botga ulaning</b>
          <span>Topshiriq, ariza va murojaatlar bo'yicha xabarlar telefoningizga darhol keladi. Murojaatni botdan ham yuborish mumkin.</span>
        </div>
        <a className="btn tg-btn" href={d.link} target="_blank" rel="noreferrer" onClick={startWaiting}>
          {waiting ? <LoaderCircle className="spin" /> : <Send />} {waiting ? 'Ulanish kutilmoqda…' : 'Botga ulanish'}
        </a>
        <button className="btn ghost sm icon tg-close" aria-label="Yopish"
          onClick={() => { sessionStorage.setItem('tg_banner_hidden', '1'); setHidden(true) }}><X /></button>
      </div>
    )
  }

  return (
    <div className="card tg-card" id="telegram">
      <div className="card-head">
        <h2><Send size={19} /> Telegram bot</h2>
        {d.linked
          ? <span className="pill green"><CircleCheck size={12} /> Ulangan</span>
          : <span className="pill gray">Ulanmagan</span>}
      </div>
      {d.linked ? (
        <>
          <p className="muted small">Hisobingiz <b>{handle}</b> botiga ulangan. Barcha bildirishnomalar Telegram'ga ham keladi.</p>
          <div className="btn-group">
            <a className="btn soft" href={d.bot_url} target="_blank" rel="noreferrer"><ExternalLink /> Botni ochish</a>
            <button className="btn danger-outline" onClick={() => setConfirm(true)}><Unlink /> Botdan uzish</button>
          </div>
        </>
      ) : (
        <>
          <ul className="tg-points">
            <li><BellRing size={15} /> Topshiriq, ariza va murojaatlar bo'yicha xabarlar darhol keladi</li>
            <li><Send size={15} /> AKT ga murojaatni botdan yuborish mumkin</li>
          </ul>
          <p className="muted small">Tugmani bosing — Telegram ochiladi, unda <b>«Start»</b> ni bosing. Hisobingiz avtomatik ulanadi.</p>
          <div className="btn-group">
            <a className="btn tg-btn" href={d.link} target="_blank" rel="noreferrer" onClick={startWaiting}>
              {waiting ? <LoaderCircle className="spin" /> : <Send />} {waiting ? 'Ulanish kutilmoqda…' : `${handle} ga ulanish`}
            </a>
          </div>
        </>
      )}
      {confirm && (
        <Confirm title="Botdan uzasizmi?" text="Telegram'ga xabarlar kelmay qoladi. Keyin istalgan vaqtda qayta ulash mumkin."
          confirmLabel="Ha, uzish" kind="danger" icon={Unlink} onConfirm={unlink} onClose={() => setConfirm(false)} />
      )}
    </div>
  )
}
