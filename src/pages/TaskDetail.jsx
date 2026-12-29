import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlarmClock, CalendarClock, Check, ChevronLeft, CircleCheck, ClipboardCheck, ClipboardList, Clock, Download,
  FileText, FileWarning, Flag, History, LoaderCircle, Package, Paperclip, Pencil, Play, RefreshCw, Repeat, RotateCcw, Send, ShieldCheck, Sparkles,
  TriangleAlert, Undo2, User, UserCheck, X,
} from 'lucide-react'
import { download, get, post, upload } from '../api'
import { useAuth } from '../auth'
import FilePicker from '../components/FilePicker'
import { Confirm } from '../components/Modal'
import Pill from '../components/Pill'
import { Alert, Skeletons } from '../components/ui'
import { dueText, fmtDate, fmtDateTime, isDueHot, PRIORITIES, RECURRENCES, TASK_STATUSES } from '../labels'
import { t } from '../i18n'
import { ReturnWarnNote, warnLabel, warnLaw } from '../components/ReturnWarn'

const EVENT_STYLE = {
  assign: [Send, 'tone-blue'], start: [Play, 'tone-violet'], report: [ClipboardCheck, 'tone-amber'],
  accept: [CircleCheck, 'tone-green'], return: [Undo2, 'tone-red'], edit: [Pencil, 'tone-amber'],
  explain: [FileWarning, 'tone-red'], warn: [TriangleAlert, 'tone-red'],
}

export function Files({ items }) {
  const [err, setErr] = useState('')
  if (!items?.length) return null
  return (
    <ul className="file-list dl">
      {items.map((f) => (
        <li key={f.id}>
          <Paperclip size={14} />
          <span className="fname">{f.name}</span>
          <button className="btn ghost sm" onClick={() => download(f.url, f.name).catch((e) => setErr(e.message))}><Download /> {t('Yuklab olish')}</button>
        </li>
      ))}
      {err && <Alert kind="error">{err}</Alert>}
    </ul>
  )
}

// Xodim yuborgan hisobotini rahbar qabul qilgunga qadar o'zgartiradi: matn, fayl qo'shish/olib tashlash
// Hisobot fayli qoidalari (server ham shuni tekshiradi)
const REPORT_ACCEPT = '.doc,.docx,.xls,.xlsx,.pdf,.zip,.rar,.jpg,.jpeg,.png,.webp,.heic'
const REPORT_MAX_MB = 10
function reportFileError(files, bigHint = false) {
  const ext = REPORT_ACCEPT.split(',')
  for (const f of files) {
    if (!ext.some((e) => f.name.toLowerCase().endsWith(e))) {
      return t('«{name}» qabul qilinmaydi. Faqat Word, Excel, PDF, ZIP, RAR yoki rasm (JPG, PNG) yuklang.', { name: f.name })
    }
    if (f.size > REPORT_MAX_MB * 1024 * 1024) {
      const msg = t('«{name}» juda katta ({mb} MB dan oshmasin).', { name: f.name, mb: REPORT_MAX_MB })
      return bigHint ? `${msg} ${t("Faylning qisqa qismini (birinchi sahifalar, xulosa) biriktiring va pastdagi «Asl fayl 10 MB dan katta» belgisini qo'ying — ballingizga ta'sir qilmaydi.")}` : msg
    }
  }
  return ''
}

export function ReportFileRules() {
  return (
    <div className="file-rules">
      <ShieldCheck size={16} />
      <div>
        <b>{t('Fayl yuklash qoidalari')}</b>
        <ul>
          <li>{t('Faqat bitta fayl yuklanadi')}</li>
          <li>{t('Hajmi — {mb} MB dan oshmasin', { mb: REPORT_MAX_MB })}</li>
          <li>{t('Turlari: Word (.doc, .docx), Excel (.xls, .xlsx), PDF, ZIP, RAR, rasm (JPG, PNG)')}</li>
          <li>{t("Bir nechta fayl bo'lsa — ularni bitta ZIP yoki RAR arxivga joylang")}</li>
        </ul>
      </div>
    </div>
  )
}

// Asl fayl 10 MB dan katta: xodim qisqa qismini biriktiradi va asl fayl qayerdaligini yozadi
function LargeFileField({ on, note, onToggle, onNote }) {
  return (
    <div className="large-file-field">
      <label className="check-row">
        <input type="checkbox" checked={on} onChange={(e) => onToggle(e.target.checked)} />
        <span><Package size={15} /> {t('Asl fayl {mb} MB dan katta', { mb: REPORT_MAX_MB })}</span>
      </label>
      {on && (
        <div className="stack" style={{ gap: 6 }}>
          <p className="muted small" style={{ margin: 0 }}>{t("Faylning qisqa qismini (birinchi sahifalar, xulosa, jadval) yuqorida biriktiring va asl fayl qayerdaligini yozing. Rahbar asl faylni ko'rib qabul qiladi; fayl hajmi ballingizga ta'sir qilmaydi.")}</p>
          <input type="text" maxLength={500} value={note} onChange={(e) => onNote(e.target.value)}
            placeholder={t("Masalan: skan 80 MB, fleshda rahbarga topshirildi / Google Drive havolasi")} />
        </div>
      )}
    </div>
  )
}

// Hisobot ostida: «asl fayl katta» belgisi (xodim va rahbar ko'radi; rahbarga — shu oyda necha marta)
export function LargeFileBox({ a, leader = false }) {
  if (!a.large_file_note) return null
  return (
    <div className="large-file-box">
      <Package size={16} />
      <div>
        <b>{t("Asl fayl katta — boshqa yo'l bilan topshirilgan")}:</b> {a.large_file_note}
        <div className="small">
          {leader
            ? t("Asl faylni tekshirib, qabul qiling yoki qaytaring. KPI balli AI bahosi bilan emas, qabul qilingach hisoblanadi. Bu oy shu belgi bilan: {n} marta.", { n: a.large_file_month || 1 })
            : t('KPI balingiz rahbar qabul qilgach hisoblanadi.')}
        </div>
      </div>
    </div>
  )
}

export function ReportFile({ files, onChange, label, onError, bigHint = false }) {
  const pick = (list) => {
    const err = reportFileError(list, bigHint)
    onError(err)
    onChange(err ? [] : list.slice(0, 1))
  }
  return <FilePicker files={files} onChange={pick} label={label} accept={REPORT_ACCEPT} multiple={false} />
}

function EditReport({ a, onDone, onCancel }) {
  const [comment, setComment] = useState(a.report)
  const [big, setBig] = useState(!!a.large_file_note)
  const [bigNote, setBigNote] = useState(a.large_file_note || '')
  const [files, setFiles] = useState([])
  const [remove, setRemove] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = (id) => setRemove((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]))

  const save = async () => {
    if (!comment.trim()) return setError(t('Bajarilgan ish haqida qisqacha hisobot yozing.'))
    if (big && bigNote.trim().length < 5) return setError(t('Asl fayl qayerda ekanini yozing.'))
    setBusy(true)
    setError('')
    try {
      onDone(await upload(`/task-assignments/${a.id}/edit/`, { comment, files, remove_files: remove, large_file_note: big ? bigNote.trim() : '' }), 'edit')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack edit-report">
      <p className="muted small">{t("Rahbar qabul qilgunga qadar hisobotni o'zgartirishingiz mumkin. O'zgartirilgan hisobotni AI qayta tekshiradi.")}</p>
      <label className="field">
        <span>{t('Hisobot')}</span>
        <textarea rows={4} value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} />
      </label>
      {a.report_files?.length > 0 && (
        <ul className="file-list">
          {a.report_files.map((f) => {
            const gone = remove.includes(f.id)
            return (
              <li key={f.id} className={gone ? 'removed' : ''}>
                <Paperclip size={14} />
                <span className="fname">{f.name}</span>
                {gone && <span className="muted small">{files.length ? t('yangi fayl bilan almashtiriladi') : t('olib tashlanadi')}</span>}
                <button type="button" className="btn ghost sm icon" onClick={() => toggle(f.id)}
                  aria-label={gone ? t('Qaytarish') : t('Olib tashlash')} title={gone ? t('Qaytarish') : t('Olib tashlash')}>
                  {gone ? <RotateCcw /> : <X />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="field">
        <ReportFile files={files} label={a.report_files?.length ? t('Faylni almashtirish') : t('Fayl biriktirish')} onError={setError} bigHint
          onChange={(list) => {
            setFiles(list)
            // bitta fayl: yangi fayl tanlansa — eskisi o'rniga qo'yiladi
            setRemove(list.length ? (a.report_files || []).map((f) => f.id) : [])
          }} />
      </div>
      <LargeFileField on={big} note={bigNote} onToggle={setBig} onNote={(v) => { setBigNote(v); setError('') }} />
      <ReportFileRules />
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group stretch">
        <button className="btn success" disabled={busy} onClick={save}>
          {busy ? <LoaderCircle className="spin" /> : <Send />} {t('Saqlash va qayta yuborish')}
        </button>
        <button className="btn soft" disabled={busy} onClick={onCancel}>{t('Bekor qilish')}</button>
      </div>
    </div>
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
  const [big, setBig] = useState(false)
  const [bigNote, setBigNote] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)

  const run = async (name) => {
    setConfirm(false)
    if ((name === 'report' || name === 'return') && !comment.trim()) {
      return setError(name === 'report' ? t('Bajarilgan ish haqida qisqacha hisobot yozing.') : t('Qaytarish sababini yozing.'))
    }
    if (name === 'report' && big && bigNote.trim().length < 5) return setError(t('Asl fayl qayerda ekanini yozing.'))
    setBusy(name)
    setError('')
    try {
      const d = name === 'report'
        ? await upload(`/task-assignments/${a.id}/report/`, { comment, files, large_file_note: big ? bigNote.trim() : '' })
        : await post(`/task-assignments/${a.id}/${name}/`, { comment })
      setComment('')
      setBig(false)
      setBigNote('')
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
        <h2 style={{ margin: 0 }}><ClipboardCheck size={19} /> {t('Ijroni tekshiring')}</h2>
        <p className="muted small">{t('Xodim hisobot yubordi. Ishni qabul qiling yoki izoh bilan qayta ishlashga qaytaring.')}</p>
        <label className="field">
          <span>{t('Izoh')} <span className="muted" style={{ fontWeight: 500 }}>{t('— qaytarishda majburiy')}</span></span>
          <textarea value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} placeholder={t('Izoh yoki kamchiliklar…')} />
        </label>
        <ReturnWarnNote returns={a.events.filter((e) => e.action === 'return').length} />
        {error && <Alert kind="error">{error}</Alert>}
        <div className="btn-group stretch">
          <Btn name="accept" kind="success" icon={Check}>{t('Qabul qilish')}</Btn>
          <Btn name="return" kind="danger-outline" icon={Undo2} onClick={() => (comment.trim() ? setConfirm(true) : run('return'))}>{t('Qayta ishlashga qaytarish')}</Btn>
        </div>
        {confirm && (
          <Confirm title={t('Qayta ishlashga qaytarasizmi?')} text={t("Xodim izohingizni ko'radi va ishni qayta topshiradi.")}
            confirmLabel={t('Ha, qaytarish')} kind="danger" icon={Undo2} onConfirm={() => run('return')} onClose={() => setConfirm(false)} />
        )}
      </div>
    )
  }

  return (
    <div className="card action-card stack">
      <h2 style={{ margin: 0 }}><ClipboardList size={19} /> {t('Ijro')}</h2>
      {acts.includes('start') && a.status === 'yangi' && (
        <p className="muted small">{t("Ishni boshlaganingizni belgilang — rahbar ko'radi. Tayyor bo'lgach hisobot yuboring.")}</p>
      )}
      <label className="field">
        <span>{t('Hisobot')}</span>
        <textarea rows={4} value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} placeholder={t('Nima qilindi, natija…')} />
      </label>
      <div className="field"><ReportFile files={files} onChange={setFiles} label={t('Hisobotga fayl')} onError={setError} bigHint /></div>
      <LargeFileField on={big} note={bigNote} onToggle={setBig} onNote={(v) => { setBigNote(v); setError('') }} />
      <ReportFileRules />
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group stretch">
        {acts.includes('start') && <Btn name="start" kind="soft" icon={Play}>{t('Bajarishni boshladim')}</Btn>}
        <Btn name="report" kind="success" icon={Send}>{t('Bajarildi — hisobot yuborish')}</Btn>
      </div>
    </div>
  )
}

export default function TaskDetail() {
  const { user } = useAuth()
  const { id } = useParams()
  const [a, setA] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [editing, setEditing] = useState(false)

  const load = useCallback(() => {
    get(`/task-assignments/${id}/`).then(setA).catch((e) => setError(e.status === 404 ? t('Topshiriq topilmadi.') : e.message))
  }, [id])
  useEffect(load, [load])
  // AI hisobotni tekshirayotgan paytda natijani kutamiz
  const pending = a?.ai_status === 'pending'
  useEffect(() => {
    if (!pending) return
    const timer = setInterval(() => get(`/task-assignments/${id}/`).then(setA).catch(() => {}), 5000)
    return () => clearInterval(timer)
  }, [pending, id])

  if (error && !a) return <Alert kind="error">{error}</Alert>
  if (!a) return <Skeletons n={3} />

  const tk = a.task
  const pr = PRIORITIES[tk.priority]
  const MSG = {
    start: t('Bajarish boshlandi.'), report: t('Hisobot rahbarga yuborildi.'),
    accept: t('Ijro qabul qilindi.'), return: t('Topshiriq qayta ishlashga qaytarildi.'),
    edit: t("Hisobot o'zgartirildi va rahbarga yuborildi."),
    recheck: t('Hisobot AI tekshiruviga qayta yuborildi.'),
  }
  const onDone = (d, name) => {
    window.dispatchEvent(new Event('notifications-changed')) // menyudagi sonlarni yangilash
    setA(d)
    setEditing(false)
    const aiFirst = d.ai_status === 'pending'
    setMsg(name === 'report' && aiFirst ? t('Hisobot yuborildi. Avval AI topshiriqqa mosligini tekshiradi, keyin rahbarga boradi.')
      : name === 'edit' && aiFirst ? t("Hisobot o'zgartirildi. AI uni qayta tekshiradi, keyin rahbarga boradi.")
        : MSG[name])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // rahbar so'ragan eng oxirgi tushuntirish xati yoki qaytarish bo'yicha ogohlantirish (qabul qilingach ko'rsatilmaydi)
  const explainEv = a.assignee === user?.id && a.status !== 'qabul_qilindi' ? [...a.events].reverse().find((e) => e.action === 'explain' || e.action === 'warn') : null
  const warn = explainEv?.action === 'warn' && a.explanation?.reason === 'return' ? a.explanation : null

  return (
    <>
      <Link to="/topshiriqlar" className="back-link"><ChevronLeft /> {t('Topshiriqlar')}</Link>
      <div className="detail-head">
        <div>
          <h1>{tk.title}</h1>
          <div className="row">
            <Pill def={TASK_STATUSES[a.status]} />
            <span className={`pill ${pr.tone.replace('tone-', '')}`}><Flag size={12} /> {pr.label}</span>
            {a.is_co && <span className="pill violet">{t('Hamkor ijrochi')}</span>}
            {tk.recurrence !== 'once' && <span className="pill gray"><Repeat size={12} /> {RECURRENCES[tk.recurrence]}</span>}
            {a.is_overdue && <span className="pill red solid"><AlarmClock size={12} /> {t("Muddati o'tgan")}</span>}
          </div>
        </div>
      </div>

      {msg && <Alert kind="success" style={{ marginBottom: 16 }}>{msg}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {explainEv && (
        <div className="explain-alert">
          <FileWarning />
          <div>
            {warn ? (
              <>
                <b>{t('Ogohlantirish: {label}', { label: warnLabel(warn.level) })}</b>
                <div>{t("Hisobotingiz {n}-marta qaytarildi. {law} asosida sizga nisbatan shu chora qo'llanilishi mumkin. Tushuntirish xatini yozib yuboring.", { n: warn.returns, law: warnLaw(warn.level) })}</div>
              </>
            ) : (
              <>
                <b>{t("Rahbar tushuntirish xati so'radi")}</b>
                <div>{t("Topshiriq muddatida bajarilmagani sababli {name} sizdan tushuntirish xati yozib topshirishingizni so'radi.", { name: explainEv.actor_name })}</div>
                {explainEv.comment && <div className="explain-note">{t('Izoh')}: {explainEv.comment}</div>}
              </>
            )}
            <small className="muted">{fmtDateTime(explainEv.created_at)}</small>
            {a.explanation && (
              <div style={{ marginTop: 10 }}>
                {['pending', 'returned'].includes(a.explanation.state)
                  ? <Link className="btn danger sm" to={`/tushuntirish-xatlari/${a.explanation.id}`}><Pencil /> {t('Tushuntirish xatini yozish')}</Link>
                  : <Link className="btn soft sm" to={`/tushuntirish-xatlari/${a.explanation.id}`}><CircleCheck /> {t('Xat yuborilgan — ko\'rish')}</Link>}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="detail-grid">
        <div className="stack">
          {a.allowed_actions.some((x) => !['edit', 'recheck'].includes(x)) && <ActionBox a={a} onDone={onDone} />}
          <div className="card">
            <h2><FileText size={19} /> {t('Topshiriq')}</h2>
            {tk.description ? <div className="reason">{tk.description}</div> : <p className="muted">{t('Matn kiritilmagan.')}</p>}
            <Files items={a.task_files} />
            <div className="divider" />
            <dl className="info-list">
              <Info icon={User} label={t('Topshiriq berdi')}>{tk.created_by_name}</Info>
              <Info icon={UserCheck} label={t('Ijrochi')}>{a.assignee_name}{a.assignee_department ? ` · ${a.assignee_department}` : ''}</Info>
              {a.due_at && (
                <Info icon={CalendarClock} label={t('Muddat')}>
                  <span className={isDueHot(a) ? 'text-danger' : ''}>{fmtDateTime(a.due_at)}</span>
                  {['yangi', 'bajarilmoqda', 'qaytarildi'].includes(a.status) && (
                    <div className={`small ${isDueHot(a) ? 'text-danger due-hot' : 'muted'}`}>{dueText(a.due_at)}</div>
                  )}
                </Info>
              )}
              {a.period_start && <Info icon={Repeat} label={t('Davr')}>{t('{date} dan', { date: fmtDate(a.period_start) })}</Info>}
              <Info icon={Clock} label={t('Berilgan')}>{fmtDateTime(a.created_at)}</Info>
            </dl>
          </div>
          {a.report && (
            <div className="card">
              <div className="card-head-row">
                <h2><ClipboardCheck size={19} /> {t('Hisobot')} <span className="muted small" style={{ fontWeight: 500 }}>· {fmtDateTime(a.reported_at)}</span></h2>
                {a.allowed_actions.includes('edit') && !editing && (
                  <button className="btn soft sm" title={t("Hisobotni yana {n} marta o'zgartirish mumkin", { n: a.edits_left })}
                    onClick={() => { setEditing(true); setMsg('') }}><Pencil /> {t("O'zgartirish")}{a.edits_left != null && ` (${a.edits_left})`}</button>
                )}
                {a.edits_left === 0 && <span className="muted small">{t("O'zgartirish imkoniyati tugadi")}</span>}
              </div>
              {editing ? <EditReport a={a} onDone={onDone} onCancel={() => setEditing(false)} /> : (
                <>
                  <div className="reason">{a.report}</div>
                  <LargeFileBox a={a} leader={a.assignee !== user?.id} />
                  <Files items={a.report_files} />
                </>
              )}
              {a.old_report_files?.length > 0 && (
                <details className="old-files">
                  <summary className="muted small">{t('Oldingi (qaytarilgan) hisobot fayllari')} · {a.old_report_files.length}</summary>
                  <Files items={a.old_report_files} />
                </details>
              )}
              <AiCheck a={a} onDone={onDone} />
              {a.review_comment && (
                <Alert kind={a.status === 'qaytarildi' ? 'error' : 'success'} style={{ marginTop: 12 }}>
                  <b>{t('Rahbar izohi:')}</b> {a.review_comment}
                </Alert>
              )}
            </div>
          )}
        </div>
        <div className="card">
          <h2><History size={19} /> {t('Tarix')}</h2>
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

// AI vaqtincha ishlamayapti (mablag' tugagan): hisobot kutib turadi, xodim uni o'zgartirmasdan qayta yuboradi
function AiWaiting({ a, onDone }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const canSend = onDone && a.allowed_actions.includes('recheck')
  const send = async () => {
    setBusy(true)
    setError('')
    try {
      onDone(await post(`/task-assignments/${a.id}/recheck/`), 'recheck')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="ai-check amber">
      <div className="ai-head"><Clock size={16} /> <b>{t('AI tekshiruvini kutmoqda')}</b></div>
      <p>{canSend
        ? t("AI hozircha tekshira olmadi. Hisobotingiz saqlandi, yuborilgan vaqti o'zgarmaydi. AI ishlagach o'zi tekshiriladi, kutmasdan qayta yuborishingiz ham mumkin.")
        : `${a.ai_summary ? `${t(a.ai_summary)} ` : ''}${t("AI ishlagach hisobot o'zi tekshiriladi. Xohlasangiz, kutmasdan o'zingiz qaror qiling.")}`}</p>
      {error && <Alert kind="error">{error}</Alert>}
      {canSend && (
        <div><button type="button" className="btn primary sm" disabled={busy} onClick={send}>
          {busy ? <LoaderCircle className="spin" /> : <RefreshCw />} {t('Qayta yuborish')}
        </button></div>
      )}
    </div>
  )
}

export function AiCheck({ a, onDone }) {
  const { user } = useAuth()
  const mine = user.id === a.assignee // ijrochining o'zi ko'ryapti
  if (a.ai_status === 'pending') {
    return (
      <div className="ai-check">
        <LoaderCircle className="spin" size={16} /> {t('AI hisobotni topshiriqqa mosligini tekshirmoqda…')}
      </div>
    )
  }
  if (a.ai_status === 'waiting' && a.status === 'bajarildi') return <AiWaiting a={a} onDone={onDone} />
  if (a.ai_status === 'done' && a.ai_verdict) {
    const [tone, label] = VERDICTS[a.ai_verdict] || ['gray', a.ai_verdict]
    return (
      <div className={`ai-check ${tone}`}>
        <div className="ai-head">
          <Sparkles size={16} /> <b>{t('AI xulosasi:')}</b>
          <span className={`pill ${tone}`}>{t(label)}{a.ai_score != null ? ` · ${a.ai_score}%` : ''}</span>
        </div>
        {a.ai_summary && <p>{a.ai_summary}</p>}
        <small className="muted">
          {mine
            ? t('Bu AI yordamchining dastlabki bahosi — yakuniy qarorni rahbar qabul qiladi.')
            : t("AI yordamchi baho beradi — yakuniy qarorni o'zingiz qabul qilasiz.")}
        </small>
      </div>
    )
  }
  if (a.ai_status === 'error' && a.ai_summary) {
    return <div className="ai-check"><Sparkles size={16} /> {t('AI tekshira olmadi:')} {a.ai_summary}</div>
  }
  return null
}
