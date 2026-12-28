import { useEffect, useState } from 'react'
import { Footprints, Quote } from 'lucide-react'
import { TwinkleTree, useFestive } from '../festive'
import { t, useLang } from '../i18n'
import { WISDOM_CYRL, WISDOM_LATN } from '../wisdom'

const DAY = 86400000
const START = Date.UTC(2026, 11, 28) / DAY // 1-kun hikmati chiqqan sana
const AFTERNOON = 14 // kundalik testning ikkinchi yarmi bilan bir vaqtda

// Toshkent vaqti (UTC+5) bo'yicha: kuniga ikkitadan, hammaga bir xil; 30 kundan keyin boshidan
export function wisdomIndex(now = Date.now()) {
  const local = now + 5 * 3600000
  const day = Math.floor(local / DAY) - START
  const half = new Date(local).getUTCHours() >= AFTERNOON ? 1 : 0
  const n = WISDOM_LATN.length
  return (((day * 2 + half) % n) + n) % n
}

export default function WisdomCard() {
  const { lang } = useLang()
  const festive = useFestive()
  const [i, setI] = useState(() => wisdomIndex())
  useEffect(() => {
    const id = setInterval(() => setI(wisdomIndex()), 30000) // sahifa ochiq tursa ham o'zi almashadi
    return () => clearInterval(id)
  }, [])
  const [text, author, source, step] = (lang === 'uz' ? WISDOM_LATN : WISDOM_CYRL)[i]
  return (
    <section className="ny-card wisdom" aria-label={t('Kun hikmati')}>
      <figure className="ny-body" key={i}>
        <blockquote>{text}</blockquote>
        <figcaption><b>{author}</b> <span>· {source}</span></figcaption>
        <p className="wisdom-step"><Footprints aria-hidden="true" /> <span><b>{t('Bugungi kichik qadam')}:</b> {step}</span></p>
      </figure>
      {festive ? <div className="ny-tree-wrap"><TwinkleTree /></div> : <Quote className="wisdom-mark" aria-hidden="true" />}
    </section>
  )
}
