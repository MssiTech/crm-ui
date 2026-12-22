import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlarmClock, CalendarClock, Check, ChevronLeft, CircleCheck, ClipboardCheck, ClipboardList, Clock, Download,
  FileText, Flag, History, LoaderCircle, Paperclip, Play, Repeat, Send, Sparkles, Undo2, User, UserCheck,
} from 'lucide-react'
import { download, get, post, upload } from '../api'
import { useAuth } from '../auth'
import FilePicker from '../components/FilePicker'
import { Confirm } from '../components/Modal'
import Pill from '../components/Pill'
import { Alert, Skeletons } from '../components/ui'
import { dueText, fmtDate, fmtDateTime, PRIORITIES, RECURRENCES, TASK_STATUSES } from '../labels'

const EVENT_STYLE = {
  assign: [Send, 'tone-blue'], start: [Play, 'tone-violet'], report: [ClipboardCheck, 'tone-amber'],
  accept: [CircleCheck, 'tone-green'], return: [Undo2, 'tone-red'],
}

function Files({ items }) {
  const [err, setErr] = useState('')
  if (!items?.length) return null
  return (
    <ul className="file-list dl">
      {items.map((f) => (
        <li key={f.id}>
          <Paperclip size={14} />
          <span className="fname">{f.name}</span>
          <button className="btn ghost sm" onClick={() => download(f.url, f.name).catch((e) => setErr(e.message))}><Download /> Yuklab olish</button>
        </li>
      ))}
      {err && <Alert kind="error">{err}</Alert>}
    </ul>
  )
}

function Info({ icon: Icon, label, children }) {
  return (
    <div className="info-item">
      <div className="ii-icon"><Icon /></div>
      <div><dt>{label}</dt><dd>{children}</dd></div>
    </div>
  )
}

function ActionBox({ a, onDone }) {
  const acts = a.allowed_actions
  const [comment, setComment] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)

  const run = async (name) => {
    setConfirm(false)
    if ((name === 'report' || name === 'return') && !comment.trim()) {
      return setError(name === 'report' ? 'Bajarilgan ish haqida qisqacha hisobot yozing.' : 'Qaytarish sababini yozing.')
    }
    setBusy(name)
    setError('')
    try {
      const d = name === 'report'
        ? await upload(`/task-assignments/${a.id}/report/`, { comment, files })
        : await post(`/task-assignments/${a.id}/${name}/`, { comment })
      setComment('')
      setFiles([])
      onDone(d, name)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const Btn = ({ name, kind, icon: Icon, children, onClick }) => (
    <button className={`btn ${kind}`} disabled={!!busy} onClick={onClick || (() => run(name))}>
      {busy === name ? <LoaderCircle className="spin" /> : <Icon />} {children}
    </button>
  )

  if (acts.includes('accept')) {
    return (
      <div className="card action-card stack">
        <h2 style={{ margin: 0 }}><ClipboardCheck size={19} /> Ijroni tekshiring</h2>
        <p className="muted small">Xodim hisobot yubordi. Ishni qabul qiling yoki izoh bilan qayta ishlashga qaytaring.</p>
        <label className="field">
          <span>Izoh <span className="muted" style={{ fontWeight: 500 }}>— qaytarishda majburiy</span></span>
          <textarea value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} placeholder="Izoh yoki kamchiliklar…" />
        </label>
        {error && <Alert kind="error">{error}</Alert>}
        <div className="btn-group stretch">
          <Btn name="accept" kind="success" icon={Check}>Qabul qilish</Btn>
          <Btn name="return" kind="danger-outline" icon={Undo2} onClick={() => (comment.trim() ? setConfirm(true) : run('return'))}>Qayta ishlashga qaytarish</Btn>
        </div>
        {confirm && (
          <Confirm title="Qayta ishlashga qaytarasizmi?" text="Xodim izohingizni ko'radi va ishni qayta topshiradi."
            confirmLabel="Ha, qaytarish" kind="danger" icon={Undo2} onConfirm={() => run('return')} onClose={() => setConfirm(false)} />
        )}
      </div>
    )
  }

  return (
    <div className="card action-card stack">
      <h2 style={{ margin: 0 }}><ClipboardList size={19} /> Ijro</h2>
      {acts.includes('start') && a.status === 'yangi' && (
        <p className="muted small">Ishni boshlaganingizni belgilang — rahbar ko'radi. Tayyor bo'lgach hisobot yuboring.</p>
      )}
      <label className="field">
        <span>Hisobot</span>
        <textarea rows={4} value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} placeholder="Nima qilindi, natija…" />
      </label>
      <div className="field"><FilePicker files={files} onChange={setFiles} label="Hisobotga fayl" /></div>
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group stretch">
        {acts.includes('start') && <Btn name="start" kind="soft" icon={Play}>Bajarishni boshladim</Btn>}
        <Btn name="report" kind="success" icon={Send}>Bajarildi — hisobot yuborish</Btn>
      </div>
    </div>
  )
}

export default function TaskDetail() {
  const { id } = useParams()
  const [a, setA] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    get(`/task-assignments/${id}/`).then(setA).catch((e) => setError(e.status === 404 ? 'Topshiriq topilmadi.' : e.message))
  }, [id])
  useEffect(load, [load])
  // AI hisobotni tekshirayotgan paytda natijani kutamiz
  const pending = a?.ai_status === 'pending'
  useEffect(() => {
    if (!pending) return
    const t = setInterval(() => get(`/task-assignments/${id}/`).then(setA).catch(() => {}), 5000)
    return () => clearInterval(t)
  }, [pending, id])

  if (error && !a) return <Alert kind="error">{error}</Alert>
  if (!a) return <Skeletons n={3} />

  const t = a.task
  const pr = PRIORITIES[t.priority]
  const MSG = {
    start: 'Bajarish boshlandi.', report: 'Hisobot rahbarga yuborildi.',
    accept: 'Ijro qabul qilindi.', return: 'Topshiriq qayta ishlashga qaytarildi.',
  }
  const onDone = (d, name) => {
    window.dispatchEvent(new Event('notifications-changed')) // menyudagi sonlarni yangilash
    setA(d)
    setMsg(name === 'report' && d.ai_status === 'pending'
      ? 'Hisobot yuborildi. Avval AI topshiriqqa mosligini tekshiradi, keyin rahbarga boradi.'
      : MSG[name])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <Link to="/topshiriqlar" className="back-link"><ChevronLeft /> Topshiriqlar</Link>
      <div className="detail-head">
        <div>
          <h1>{t.title}</h1>
          <div className="row">
            <Pill def={TASK_STATUSES[a.status]} />
            <span className={`pill ${pr.tone.replace('tone-', '')}`}><Flag size={12} /> {pr.label}</span>
            {a.is_co && <span className="pill violet">Hamkor ijrochi</span>}
            {t.recurrence !== 'once' && <span className="pill gray"><Repeat size={12} /> {RECURRENCES[t.recurrence]}</span>}
            {a.is_overdue && <span className="pill red solid"><AlarmClock size={12} /> Muddati o'tgan</span>}
          </div>
        </div>
      </div>

      {msg && <Alert kind="success" style={{ marginBottom: 16 }}>{msg}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}

      <div className="detail-grid">
        <div className="stack">
          {a.allowed_actions.length > 0 && <ActionBox a={a} onDone={onDone} />}
          <div className="card">
            <h2><FileText size={19} /> Topshiriq</h2>
            {t.description ? <div className="reason">{t.description}</div> : <p className="muted">Matn kiritilmagan.</p>}
            <Files items={a.task_files} />
            <div className="divider" />
            <dl className="info-list">
              <Info icon={User} label="Topshiriq berdi">{t.created_by_name}</Info>
              <Info icon={UserCheck} label="Ijrochi">{a.assignee_name}{a.assignee_department ? ` · ${a.assignee_department}` : ''}</Info>
              {a.due_at && (
                <Info icon={CalendarClock} label="Muddat">
                  {fmtDateTime(a.due_at)}
                  {['yangi', 'bajarilmoqda', 'qaytarildi'].includes(a.status) && (
                    <div className={`small ${a.is_overdue ? 'text-danger' : 'muted'}`}>{dueText(a.due_at)}</div>
                  )}
                </Info>
              )}
              {a.period_start && <Info icon={Repeat} label="Davr">{fmtDate(a.period_start)} dan</Info>}
              <Info icon={Clock} label="Berilgan">{fmtDateTime(a.created_at)}</Info>
            </dl>
          </div>
          {a.report && (
            <div className="card">
              <h2><ClipboardCheck size={19} /> Hisobot <span className="muted small" style={{ fontWeight: 500 }}>· {fmtDateTime(a.reported_at)}</span></h2>
              <div className="reason">{a.report}</div>
              <Files items={a.report_files} />
              {a.old_report_files?.length > 0 && (
                <details className="old-files">
                  <summary className="muted small">Oldingi (qaytarilgan) hisobot fayllari · {a.old_report_files.length}</summary>
                  <Files items={a.old_report_files} />
                </details>
              )}
              <AiCheck a={a} />
              {a.review_comment && (
                <Alert kind={a.status === 'qaytarildi' ? 'error' : 'success'} style={{ marginTop: 12 }}>
                  <b>Rahbar izohi:</b> {a.review_comment}
                </Alert>
              )}
            </div>
          )}
        </div>
        <div className="card">
          <h2><History size={19} /> Tarix</h2>
          <ul className="timeline">
            {a.events.map((e) => {
              const [Icon, tone] = EVENT_STYLE[e.action] || [Clock, 'tone-blue']
              return (
                <li key={e.id}>
                  <div className={`t-icon ${tone}`}><Icon /></div>
                  <div className="t-who">{e.actor_name}</div>
                  <div className="t-what">{e.action_display}</div>
                  <div className="t-time">{fmtDateTime(e.created_at)}</div>
                  {e.comment && <div className={`t-comment ${e.action === 'return' ? 'reject' : ''}`}>{e.comment}</div>}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </>
  )
}

const VERDICTS = {
  mos: ['green', 'Topshiriqqa mos'], qisman: ['amber', 'Qisman mos'], mos_emas: ['red', 'Topshiriqqa mos emas'],
}

function AiCheck({ a }) {
  const { user } = useAuth()
  const mine = user.id === a.assignee // ijrochining o'zi ko'ryapti
  if (a.ai_status === 'pending') {
    return (
      <div className="ai-check">
        <LoaderCircle className="spin" size={16} /> AI hisobotni topshiriqqa mosligini tekshirmoqda…
      </div>
    )
  }
  if (a.ai_status === 'done' && a.ai_verdict) {
    const [tone, label] = VERDICTS[a.ai_verdict] || ['gray', a.ai_verdict]
    return (
      <div className={`ai-check ${tone}`}>
        <div className="ai-head">
          <Sparkles size={16} /> <b>AI xulosasi:</b>
          <span className={`pill ${tone}`}>{label}{a.ai_score != null ? ` · ${a.ai_score}%` : ''}</span>
        </div>
        {a.ai_summary && <p>{a.ai_summary}</p>}
        <small className="muted">
          {mine
            ? "Bu AI yordamchining dastlabki bahosi — yakuniy qarorni rahbar qabul qiladi."
            : "AI yordamchi baho beradi — yakuniy qarorni o'zingiz qabul qilasiz."}
        </small>
      </div>
    )
  }
  if (a.ai_status === 'error' && a.ai_summary) {
    return <div className="ai-check"><Sparkles size={16} /> AI tekshira olmadi: {a.ai_summary}</div>
  }
  return null
}
