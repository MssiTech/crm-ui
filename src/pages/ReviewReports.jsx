// Rahbar kelgan hisobotlarni bitta sahifada tekshiradi: topshiriq, hisobot matni, fayllar, AI xulosasi —
// va shu yerning o'zida qabul qiladi yoki izoh bilan qaytaradi. Tekshirilgani ro'yxatdan chiqadi.
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import {
  AlarmClock, Check, ChevronDown, ClipboardCheck, ExternalLink, FileText, LoaderCircle, RotateCcw, Undo2, User,
} from 'lucide-react'
import { get, post, qs } from '../api'
import { useAuth } from '../auth'
import Pager from '../components/Pager'
import { Alert, Empty, Skeletons } from '../components/ui'
import { fmtDateTime, PRIORITIES, RECURRENCES } from '../labels'
import { t } from '../i18n'
import { AiCheck, Files, LargeFileBox } from './TaskDetail'
import { ReturnWarnNote } from '../components/ReturnWarn'

function ReviewCard({ a, onDone }) {
  const [comment, setComment] = useState('')
  const [returning, setReturning] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [showTask, setShowTask] = useState(false)
  const late = a.due_at && a.reported_at && new Date(a.reported_at) > new Date(a.due_at)
  const pr = PRIORITIES[a.task.priority]

  const run = async (name) => {
    if (name === 'return' && !comment.trim()) {
      setReturning(true)
      return setError(t('Qaytarish sababini yozing.'))
    }
    setBusy(name)
    setError('')
    try {
      await post(`/task-assignments/${a.id}/${name}/`, { comment })
      onDone(a, name)
    } catch (e) {
      setError(e.message)
      setBusy('')
    }
  }

  return (
    <article className="card review-card">
      <header className="review-head">
        <div>
          <Link to={`/topshiriqlar/berilgan/${a.task.id}`} className="review-title">{a.task.title} <ExternalLink size={13} /></Link>
          <div className="review-meta">
            <span><User size={13} /> <b>{a.assignee_name}</b>{a.assignee_department ? ` · ${a.assignee_department}` : ''}</span>
            {a.task.priority !== 'oddiy' && <span className={`pill ${pr.tone.replace('tone-', '')}`}>{pr.label}</span>}
            {a.task.recurrence !== 'once' && <span className="pill gray">{RECURRENCES[a.task.recurrence]}</span>}
            {a.returns > 0 && <span className="pill amber"><RotateCcw size={12} /> {t('{n} marta qaytarilgan', { n: a.returns })}</span>}
            {a.large_file_note && <span className="pill violet">📦 {t('Asl fayl katta')}</span>}
          </div>
        </div>
        <div className="review-dates small">
          <div className="muted">{t('Yuborildi')}: {fmtDateTime(a.reported_at)}</div>
          {a.due_at && (
            <div className={late ? 'text-danger' : 'muted'}>
              {late && <AlarmClock size={12} style={{ verticalAlign: -2 }} />} {t('Muddat')}: {fmtDateTime(a.due_at)}{late ? ` · ${t('kechikkan')}` : ''}
            </div>
          )}
        </div>
      </header>

      {(a.task_description || a.task_files?.length > 0) && (
        <>
          <button type="button" className="btn ghost sm" onClick={() => setShowTask(!showTask)}>
            <ChevronDown style={{ transform: showTask ? 'rotate(180deg)' : 'none' }} /> <FileText size={14} /> {t('Topshiriq matni')}
          </button>
          {showTask && (
            <div className="review-task">
              {a.task_description && <div className="reason">{a.task_description}</div>}
              <Files items={a.task_files} />
            </div>
          )}
        </>
      )}

      <div className="review-report">
        <div className="small muted" style={{ marginBottom: 6 }}><ClipboardCheck size={14} style={{ verticalAlign: -2 }} /> {t('Hisobot')}</div>
        <div className="reason">{a.report || '—'}</div>
        <LargeFileBox a={a} leader />
        <Files items={a.report_files} />
        <AiCheck a={a} />
      </div>

      {returning && (
        <label className="field">
          <span>{t('Qaytarish sababi')}</span>
          <textarea autoFocus rows={3} value={comment} onChange={(e) => { setComment(e.target.value); setError('') }}
            placeholder={t('Nima kamchilik bor, nimani tuzatish kerak…')} />
        </label>
      )}
      {returning && <ReturnWarnNote returns={a.returns || 0} />}
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group review-actions">
        {returning ? (
          <>
            <button className="btn" disabled={!!busy} onClick={() => { setReturning(false); setError('') }}>{t('Bekor qilish')}</button>
            <button className="btn danger" disabled={!!busy} onClick={() => run('return')}>
              {busy === 'return' ? <LoaderCircle className="spin" /> : <Undo2 />} {t('Qaytarish')}
            </button>
          </>
        ) : (
          <>
            <button className="btn danger-outline" disabled={!!busy} onClick={() => setReturning(true)}><Undo2 /> {t('Qaytarish')}</button>
            <button className="btn success" disabled={!!busy} onClick={() => run('accept')}>
              {busy === 'accept' ? <LoaderCircle className="spin" /> : <Check />} {t('Qabul qilish')}
            </button>
          </>
        )}
      </div>
    </article>
  )
}

export default function ReviewReports() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') || 1)
  const task = params.get('task') || ''
  const [data, setData] = useState(null)
  const [done, setDone] = useState({ accept: 0, return: 0 })

  const load = useCallback(() => {
    get(`/task-assignments/${qs({ box: 'review', task, page })}`).then(setData).catch(() => setData({ count: 0, results: [] }))
  }, [task, page])
  useEffect(() => { setData(null); load() }, [load])

  if (!user.can_assign_tasks) return <Navigate to="/topshiriqlar" replace />

  const onDone = (a, name) => {
    setDone((d) => ({ ...d, [name]: d[name] + 1 }))
    const rest = data.results.filter((x) => x.id !== a.id)
    setData({ ...data, count: data.count - 1, results: rest })
    if (!rest.length) load() // keyingi hisobotlar
    window.dispatchEvent(new Event('notifications-changed'))
  }
  const pages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Hisobotlarni tekshirish')}</h1>
          <div className="sub">
            {data ? t('{n} ta hisobot tekshiruvni kutmoqda', { n: data.count }) : t('Yuklanmoqda…')}
            {task && <> · <Link to="/topshiriqlar/tekshirish">{t('Barcha topshiriqlar')}</Link></>}
          </div>
        </div>
      </div>
      {(done.accept > 0 || done.return > 0) && (
        <Alert kind="success" style={{ marginBottom: 16 }}>
          {t('Bu safar: {a} ta qabul qilindi, {r} ta qaytarildi. Xodimlarga xabar yuborildi.', { a: done.accept, r: done.return })}
        </Alert>
      )}
      {!data ? <Skeletons n={3} /> : !data.results.length ? (
        <div className="card"><Empty icon={ClipboardCheck} title={t("Tekshiriladigan hisobot yo'q")}>{t('Yangi hisobot kelganda shu yerda paydo bo\'ladi.')}</Empty></div>
      ) : (
        <div className="stack">
          {data.results.map((a) => <ReviewCard key={a.id} a={a} onDone={onDone} />)}
        </div>
      )}
      {data && <Pager page={page} pages={pages} total={data.count} onChange={(p) => setParams({ ...(task ? { task } : {}), page: p })} />}
    </>
  )
}
