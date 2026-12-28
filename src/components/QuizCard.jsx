// Bosh sahifadagi kundalik test kartasi: test ochiq bo'lsa — katta karta, aks holda — bitta qator.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, CircleHelp, Clock, GraduationCap, Minus, Play, Trophy, X } from 'lucide-react'
import { get } from '../api'
import { t } from '../i18n'
import { quizLevel } from '../quizLevels'

const HOT_MINUTES = 30 // yopilishiga shuncha qolganda karta qizg'ish bo'ladi
const DOT = { passed: ['good', Check, "O'tdingiz"], failed: ['bad', X, "O'tmadingiz"], missed: ['gone', Minus, 'Topshirilmagan'] }

function minutesLeft(end) {
  const [h, m] = end.split(':').map(Number)
  const d = new Date()
  return Math.ceil((new Date(d).setHours(h, m, 0, 0) - d) / 60000)
}

function leftText(n) {
  const h = Math.floor(n / 60)
  if (!h) return t('{m} daqiqa qoldi', { m: n })
  return n % 60 ? t('{h} soat {m} daqiqa qoldi', { h, m: n % 60 }) : t('{h} soat qoldi', { h })
}

function Dots({ sessions, active }) {
  return (
    <span className="quiz-dots">
      {sessions.map((s, i) => {
        const [cls, Icon, label] = DOT[s.state] || [s === active ? 'now' : '']
        const title = `${t('{n}-test', { n: i + 1 })}${label ? `: ${t(label)}` : ''}`
        return <i key={i} className={cls} title={title} role="img" aria-label={title}>{Icon ? <Icon /> : i + 1}</i>
      })}
    </span>
  )
}

export default function QuizCard({ user }) {
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  useEffect(() => {
    let alive = true
    // Karta yordamchi: yuklanmasa, bosh sahifa usiz ishlayveradi
    const load = () => get('/quiz/today/').then((r) => alive && setD(r)).catch(() => {})
    load()
    const timer = setInterval(load, 30000)
    return () => { alive = false; clearInterval(timer) }
  }, [])
  if (!d?.sessions.length) return null

  const chala = d.sessions.find((s) => s.state === 'in_progress')
  const active = chala || d.sessions.find((s) => s.state === 'open')
  const next = d.sessions.find((s) => s.state === 'upcoming')

  if (!active) {
    const done = d.sessions.filter((s) => s.state === 'passed' || s.state === 'failed')
    const passed = done.filter((s) => s.state === 'passed').length
    return (
      <button type="button" className="card quiz-line" onClick={() => navigate('/testlar')}>
        {next ? <Clock /> : done.length ? <Trophy /> : <GraduationCap />}
        <span>
          <b>{next ? t('Keyingi test soat {time} da chiqadi', { time: next.start })
            : done.length ? t('Bugungi testlar tugadi: {n} tadan {passed} tasidan o\'tdingiz', { n: done.length, passed })
              : t('Ertaga sizni yangi testlar kutadi')}</b>
          {d.streak > 0 && <span className="muted small"> 🔥 {t('{n} kun ketma-ket', { n: d.streak })}</span>}
        </span>
        <Dots sessions={d.sessions} />
      </button>
    )
  }

  const count = d.sessions.filter((s) => s.state === 'open' || s.state === 'in_progress').length
  const left = minutesLeft(active.end)
  const level = quizLevel(d.month.passed)
  const name = user.display_name || user.username
  return (
    <section className={`quiz-start quiz-home ${left > 0 && left <= HOT_MINUTES ? 'hot' : ''}`} aria-label={t('Kundalik test')}>
      <div>
        <h2>🎯 {chala ? t('{name}, testingiz chala qoldi!', { name }) : t('{name}, {n} ta test sizni kutyapti!', { name, n: count })}</h2>
        <p>
          {d.streak > 0 ? <>🔥 {t('{n} kun ketma-ket', { n: d.streak })}. {t('Shu zaylda davom eting!')}</>
            : d.month.taken ? t("Bugun yangi seriyani boshlang!") : t("Birinchi testingizni sinab ko'ring!")}
        </p>
        <div className="quiz-facts">
          <span><Clock /> {left > 0 ? leftText(left) : t('Soat {time} gacha ochiq.', { time: active.end })}</span>
          <span><CircleHelp /> {t('6 ta savol, {n} daqiqagacha', { n: Math.ceil((6 * d.seconds) / 60) })}</span>
          {level.next && <span>{level.next.badge} {t('«{level}» unvonigacha {n} ta test', { level: t(level.next.name), n: level.next.left })}</span>}
        </div>
        <div className="quiz-home-foot">
          <button type="button" className="btn quiz-go" onClick={() => navigate('/testlar', { state: { startQuiz: active.session } })}>
            <Play /> {chala ? t('Testni davom ettirish') : t('Testni boshlash')}
          </button>
          <Dots sessions={d.sessions} active={active} />
        </div>
      </div>
      <GraduationCap className="quiz-cap" aria-hidden="true" />
    </section>
  )
}
