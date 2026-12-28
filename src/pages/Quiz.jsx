// Kundalik test: vaqti kelgan test o'zi chiqadi. Vaqt va to'g'ri javobni server nazorat qiladi.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, CircleCheck, CircleHelp, Clock, FileSpreadsheet, GraduationCap, LoaderCircle, Play, Star, Target, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { get, post, qs } from '../api'
import QuizImport from '../components/QuizImport'
import { Alert, Empty, Skeletons } from '../components/ui'
import { Confetti } from '../festive'
import { getLang, t } from '../i18n'
import { quizLevel } from '../quizLevels'

const DONE = { passed: ['green', "O'tdingiz"], failed: ['red', "O'tmadingiz"], missed: ['gray', 'Topshirilmagan'] }

const PRAISE = ["Barakalla!", "Zo'r!", "Qoyil!", "Aniq nishonga!", "Ajoyib!", "Mana bu bilim!"]
const CHEER = ["Hechqisi yo'q, endi bilib oldingiz!", "Yaqin edingiz!", "Keyingisi albatta to'g'ri bo'ladi!"]
const FINAL = ["Bugun omad charchagan ekan. Keyingi testda qaytaradi!", "Boshlanishi bor. Keyingi safar ko'proq bo'ladi!", "Yo'lning yarmidasiz, davom eting!",
  "Atigi bittasi yetmadi. Keyingi safar albatta!", "Juda yaxshi natija!", "Bexato! Bugungi qahramon — siz!"]

// Orqaga sanaydigan halqa
function Timer({ left, seconds, stopped }) {
  const len = 2 * Math.PI * 26
  return (
    <div className={`quiz-timer ${left <= 10 && !stopped ? 'hot' : ''}`} role="timer">
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" />
        <circle className="arc" cx="30" cy="30" r="26" strokeDasharray={len} strokeDashoffset={len * (1 - left / seconds)} />
      </svg>
      <b>{left}</b>
    </div>
  )
}

const showNext = (el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })

function Player({ session, seconds, onExit }) {
  const [d, setD] = useState(null)
  const [res, setRes] = useState(null)
  const [left, setLeft] = useState(0)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const deadline = useRef(0)
  const sending = useRef(false)

  const next = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const r = await post('/quiz/question/', { session })
      deadline.current = Date.now() + (r.question?.seconds_left || 0) * 1000
      setLeft(r.question?.seconds_left || 0)
      setRes(null)
      setD(r)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }, [session])
  useEffect(() => { next() }, [next])

  const q = d?.question
  // Shu testdagi javoblar (to'g'ri/xato) va oxirgi ketma-ket to'g'ri javoblar soni
  const marks = q ? (res ? [...q.marks, res.correct] : q.marks) : []
  const combo = marks.length - 1 - marks.lastIndexOf(false)
  const send = useCallback(async (choice) => {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setError('')
    try {
      setRes(await post('/quiz/answer/', { session, order: q.order, choice }))
      window.dispatchEvent(new Event('notifications-changed'))
    } catch (e) { setError(e.message) } finally { sending.current = false; setBusy(false) }
  }, [session, q])

  // Vaqt tugasa — javobsiz yuboriladi
  useEffect(() => {
    if (!q || res || error) return
    const tick = () => {
      const s = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) send(null)
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [q, res, error, send])

  if (error) {
    return (
      <div className="quiz-stage">
        <div className="stack">
          <Alert kind="error">{error}</Alert>
          <button className="btn primary" onClick={next}>{t('Qayta urinish')}</button>
        </div>
      </div>
    )
  }
  if (!d) return <Skeletons n={3} />
  if (!q) {
    return (
      <div className="quiz-stage">
        <div className={`card quiz-result fade-in ${d.passed ? 'win' : ''}`}>
          {d.passed && <Confetti />}
          <div className="quiz-trophy" aria-hidden="true">{d.passed ? '🏆' : '💪'}</div>
          <div className="quiz-stars" aria-hidden="true">
            {Array.from({ length: d.total }, (_, i) => <Star key={i} className={i < d.score ? 'on' : ''} style={{ animationDelay: `${i * 0.18}s` }} />)}
          </div>
          <h1>{d.passed ? t("Testdan o'tdingiz!") : t("Bu safar o'tmadingiz")}</h1>
          <p>{t(FINAL[Math.round((d.score / (d.total || 1)) * 5)])}</p>
          <p className="quiz-score">{t("To'g'ri javoblar: {n} / {total}", { n: d.score, total: d.total })}</p>
          <button className="btn primary quiz-go" onClick={onExit}><ChevronLeft /> {t('Testlarga qaytish')}</button>
        </div>
      </div>
    )
  }
  const letters = getLang() === 'uz' ? 'ABCD' : 'АБВГ'
  return (
    <div className="quiz-stage">
      <div className="card quiz-card" key={q.order}>
        <div className="quiz-hero">
          <div className="quiz-top">
            <span className="quiz-dots" role="img" aria-label={`${q.order} / ${q.count}`}>
              {Array.from({ length: q.count }, (_, i) => (
                <i key={i} className={i < marks.length ? (marks[i] ? 'good' : 'bad') : i === marks.length && !res ? 'now' : ''}>
                  {i < marks.length ? (marks[i] ? <Check /> : <X />) : i + 1}
                </i>
              ))}
            </span>
            <Timer left={left} seconds={seconds} stopped={!!res} />
          </div>
          {q.topic && <span className="quiz-topic">{q.topic}</span>}
          <h2 className="quiz-text">{q.text}</h2>
        </div>
        <div className="quiz-body">
          <div className={`quiz-options ${res ? 'done' : ''}`}>
            {q.options.map((o, i) => {
              const good = res && i === res.correct_choice
              const bad = res && i === res.choice && !res.correct
              return (
                <button key={i} type="button" disabled={busy || !!res} onClick={() => send(i)} className={good ? 'good' : bad ? 'bad' : ''}
                  style={{ animationDelay: `${i * 0.06}s` }}>
                  <b>{good ? <Check /> : bad ? <X /> : letters[i]}</b><span>{o}</span>
                </button>
              )
            })}
          </div>
          {res && (
            <div className="stack fade-in" role="status">
              {res.correct && combo >= 2 && <div className="quiz-combo" key={combo}>🔥 {t("{n} ta ketma-ket to'g'ri!", { n: combo })}</div>}
              <Alert kind={res.correct ? 'success' : 'warning'}>
                <b>{res.correct ? t(PRAISE[q.order % PRAISE.length]) : <>{res.choice == null ? t('Vaqt tugadi') : t("Noto'g'ri")}. {t(CHEER[q.order % CHEER.length])}</>}</b>
                {res.explanation && <div>{res.explanation}</div>}
                {res.source && <small className="muted">{t('Manba')}: {res.source}</small>}
              </Alert>
              <button className="btn primary quiz-go" ref={showNext} disabled={busy} onClick={next}>
                {res.finished ? t("Natijani ko'rish") : t('Keyingi savol')} {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Results() {
  const [month, setMonth] = useState('')
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => {
    let alive = true
    setError('')
    get(`/quiz/results/${qs({ month })}`).then((r) => alive && setD(r)).catch((e) => alive && setError(e.message))
    return () => { alive = false }
  }, [month])
  if (error) return <Alert kind="error">{error}</Alert>
  if (!d) return <Skeletons n={4} />
  const s = search.trim().toLowerCase()
  const rows = d.rows.filter((r) => !s || `${r.full_name} ${r.department}`.toLowerCase().includes(s))
  return (
    <div className="stack">
      <div className="quiz-filters">
        <input type="month" aria-label={t('Oy')} value={d.month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Xodim yoki bo'lim…")} />
        <span className="muted small">{t("Shu kungacha o'tkazilgan testlar: {n}", { n: d.possible })}</span>
      </div>
      <div className="card table-wrap" style={{ padding: 0 }}>
        <table className="responsive">
          <thead><tr><th>{t('Xodim')}</th><th>{t("Bo'lim")}</th><th>{t('Topshirdi')}</th><th>{t("O'tdi")}</th><th>{t("To'g'ri javoblar")}</th><th>{t('KPI testlari')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="primary-cell"><b>{r.full_name}</b><div className="muted small">{r.role_display}</div></td>
                <td data-label={t("Bo'lim")}>{r.department || '—'}</td>
                <td data-label={t('Topshirdi')}>{r.taken}</td>
                <td data-label={t("O'tdi")}>{r.passed}</td>
                <td data-label={t("To'g'ri javoblar")}>{r.percent == null ? '—' : `${r.percent}%`}</td>
                <td data-label={t('KPI testlari')}><b className={r.kpi_percent >= 60 ? 'text-success' : ''}>{r.kpi_percent == null ? '—' : `${r.kpi_percent}%`}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty title={t('Hech kim topilmadi')} />}
      </div>
    </div>
  )
}

// Kadr va Admin: oyda ishlangan kunlar. KPI qo'shimchasi shu kunlardagi testlardan hisoblanadi
function WorkDays() {
  const [month, setMonth] = useState('')
  const [d, setD] = useState(null)
  const [edits, setEdits] = useState({})
  const [search, setSearch] = useState('')
  const [state, setState] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    setEdits({}); setState(''); setError('')
    get(`/quiz/workdays/${qs({ month })}`).then((r) => alive && setD(r)).catch((e) => alive && setError(e.message))
    return () => { alive = false }
  }, [month])
  if (!d) return error ? <Alert kind="error">{error}</Alert> : <Skeletons n={4} />
  const save = async () => {
    setState('busy'); setError('')
    try {
      const days = Object.fromEntries(Object.entries(edits).map(([id, v]) => [id, v === '' ? null : Number(v)]))
      setD(await post('/quiz/workdays/', { month: d.month, days }))
      setEdits({}); setState('saved')
    } catch (e) { setError(e.message); setState('') }
  }
  const bad = Object.values(edits).some((v) => v !== '' && !(/^\d+$/.test(v) && Number(v) <= d.limit))
  const s = search.trim().toLowerCase()
  const rows = d.rows.filter((r) => !s || `${r.full_name} ${r.department}`.toLowerCase().includes(s))
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>{t("Xodim oyda necha kun ishlaganini kiriting. Bo'sh qolsa, dushanba–juma kunlari hisoblanadi.")}</p>
      <div className="quiz-filters">
        <input type="month" aria-label={t('Oy')} value={d.month} disabled={state === 'busy'} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Xodim yoki bo'lim…")} />
        <button className="btn primary" disabled={bad || state === 'busy' || !Object.keys(edits).length} onClick={save}>{t('Saqlash')}</button>
      </div>
      {error && <Alert kind="error">{error}</Alert>}
      {bad && <Alert kind="warning">{t('Kun soni 0 dan {n} gacha butun son bo\'lsin.', { n: d.limit })}</Alert>}
      {state === 'saved' && <Alert kind="success">{t('Saqlandi')}</Alert>}
      <div className="card table-wrap" style={{ padding: 0 }}>
        <table className="responsive">
          <thead><tr><th>{t('Xodim')}</th><th>{t("Bo'lim")}</th><th>{t('Ishlagan kunlari')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="primary-cell"><b>{r.full_name}</b><div className="muted small">{r.role_display}</div></td>
                <td data-label={t("Bo'lim")}>{r.department || '—'}</td>
                <td data-label={t('Ishlagan kunlari')}>
                  <input type="number" min="0" max={d.limit} style={{ width: 90 }} aria-label={`${r.full_name}: ${t('Ishlagan kunlari')}`}
                    value={edits[r.id] ?? r.days ?? ''} onChange={(e) => { setState(''); setEdits({ ...edits, [r.id]: e.target.value }) }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty title={t('Hech kim topilmadi')} />}
      </div>
    </div>
  )
}

export default function Quiz() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState('')
  const [tab, setTab] = useState('mine')
  const [importing, setImporting] = useState(false)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const wanted = useLocation().state?.startQuiz // bosh sahifadagi «Testni boshlash»

  const load = useCallback(() => { get('/quiz/today/').then(setD).catch((e) => setError(e.message)) }, [])
  // Sahifa ochiq tursa ham, vaqti kelgan test o'zi chiqadi
  useEffect(() => {
    if (playing) return
    load()
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  }, [load, playing])

  const start = async (session) => {
    setBusy(true)
    setError('')
    try {
      await post('/quiz/start/', { session })
      setPlaying(session)
    } catch (e) { setError(e.message); load() } finally { setBusy(false) }
  }

  useEffect(() => {
    if (!wanted || !d) return
    navigate('.', { replace: true, state: null }) // sahifa yangilansa, keyingi test o'zi boshlanib ketmasin
    start(wanted)
  }, [wanted, d]) // eslint-disable-line react-hooks/exhaustive-deps

  if (playing) return <Player session={playing} seconds={d.seconds} onExit={() => { setPlaying('') }} />
  const find = (state) => d?.sessions.find((s) => s.state === state)
  const active = find('in_progress') || find('open')
  const next = find('upcoming')
  const level = quizLevel(d?.month.passed || 0)
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Kundalik test')}</h1>
          <div className="sub">{t("Kuniga 4 ta test: ertalab 2 ta, tushlikdan keyin 2 ta. O'tish uchun 5 ta savoldan kamida 4 tasiga to'g'ri javob bering.")}</div>
        </div>
        {d?.can_import && <button className="btn primary" onClick={() => setImporting(true)}><FileSpreadsheet /> {t('Test import')}</button>}
      </div>
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {(d?.can_view_results || d?.can_edit_days) && (
        <div className="tabs">
          <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab('mine')}>{t('Mening testlarim')}</button>
          {d.can_view_results && <button className={tab === 'results' ? 'active' : ''} onClick={() => setTab('results')}>{t('Xodimlar natijalari')}</button>}
          {d.can_edit_days && <button className={tab === 'days' ? 'active' : ''} onClick={() => setTab('days')}>{t('Ishlangan kunlar')}</button>}
        </div>
      )}
      {importing && <QuizImport onClose={() => setImporting(false)} onDone={load} />}
      {!d && !error && <Skeletons n={2} />}
      {d && tab === 'results' && <Results />}
      {d && tab === 'days' && <WorkDays />}
      {d && tab === 'mine' && (
        <div className="stack">
          <div className="card quiz-level">
            <span className="quiz-badge" aria-hidden="true">{level.badge}</span>
            <div>
              <div className="quiz-top">
                <b>{t(level.name)}</b>
                {d.streak > 0 && <span className="pill amber">🔥 {t('{n} kun ketma-ket', { n: d.streak })}</span>}
              </div>
              <div className="quiz-bar"><span style={{ width: `${level.percent}%` }} /></div>
              <div className="muted small">
                {level.next ? t("«{level}» unvonigacha yana {n} ta testdan o'ting", { level: t(level.next.name), n: level.next.left }) : t('Eng yuqori unvondasiz!')}
              </div>
            </div>
          </div>
          {!d.sessions.length && (
            <div className="card">
              <Empty icon={GraduationCap} title={t('Savollar hali yuklanmagan')} />
            </div>
          )}
          {active && (
            <div className="quiz-start">
              <div>
                <h2>{t('Test tayyor')} 🎯</h2>
                <p>{t("Boshlagach, to'xtatib bo'lmaydi.")} {active.state === 'open' && t('Soat {time} gacha ochiq.', { time: active.end })}</p>
                <div className="quiz-facts">
                  <span><CircleHelp /> {t('6 ta savol')}</span>
                  <span><Clock /> {t('{n} soniyadan', { n: d.seconds })}</span>
                  <span><Target /> {t("O'tish: 5 tadan 4 ta")}</span>
                </div>
                <button className="btn quiz-go" disabled={busy} onClick={() => start(active.session)}>
                  <Play /> {active.state === 'open' ? t('Testni boshlash') : t('Testni davom ettirish')}
                </button>
              </div>
              <GraduationCap className="quiz-cap" aria-hidden="true" />
            </div>
          )}
          {!active && d.sessions.length > 0 && (
            <div className="card">
              <Empty icon={next ? Clock : CircleCheck} title={next ? t('Keyingi test soat {time} da chiqadi', { time: next.start }) : t('Bugungi testlar tugadi')} />
            </div>
          )}
          {d.sessions.some((s) => DONE[s.state]) && (
            <div className="card stack">
              <h2 style={{ margin: 0 }}>{t('Bugungi natijalar')}</h2>
              {d.sessions.map((s, i) => DONE[s.state] && (
                <div key={i} className="quiz-top">
                  <span>{t('{n}-test', { n: i + 1 })}{s.state !== 'missed' && <b> — {s.score} / {s.total}</b>}</span>
                  <span className={`pill ${DONE[s.state][0]}`}>{t(DONE[s.state][1])}</span>
                </div>
              ))}
            </div>
          )}
          <p className="muted">{t("Shu oyda: {taken} ta test topshirdingiz, {passed} tasidan o'tdingiz.", d.month)}</p>
        </div>
      )}
    </>
  )
}
