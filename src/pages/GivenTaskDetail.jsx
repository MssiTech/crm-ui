import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlarmClock, ArrowRightLeft, Building2, CalendarClock, CheckCheck, ChevronLeft, ChevronRight, CircleCheck, ClipboardCheck,
  FileText, FileWarning, Hourglass, LoaderCircle, Pause, Pencil, Play, Repeat, Search, Trash2, UserMinus, UserPlus, Users,
} from 'lucide-react'
import Pager from '../components/Pager'
import { del, get, patch, post, qs } from '../api'
import { useAuth } from '../auth'
import { ProgressBar } from '../components/GivenTaskList'
import Modal, { Confirm } from '../components/Modal'
import ExplainRequest, { explainDoneText } from '../components/ExplainRequest'
import AssigneeEdit from '../components/AssigneeEdit'
import TaskList from '../components/TaskList'
import { Alert, Skeletons } from '../components/ui'
import { fmtDate, fmtDateTime, PRIORITIES, RECURRENCES, TASK_STATUSES } from '../labels'
import { t } from '../i18n'

const toLocal = (iso) => {
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

// Rahbar topshiriqni tahrirlaydi: sarlavha, matn, muhimlik, muddat (faqat bir martalik). Ijrochilarga botga xabar boradi.
function EditTask({ task, onSaved, onClose }) {
  const [f, setF] = useState({
    title: task.title, description: task.description || '', priority: task.priority,
    deadline: task.deadline ? toLocal(task.deadline) : '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const once = task.recurrence === 'once'
  const save = async (e) => {
    e.preventDefault()
    if (!f.title.trim()) return setError(t("Sarlavha bo'sh"))
    const body = { title: f.title.trim(), description: f.description, priority: f.priority }
    if (once) {
      if (!f.deadline) return setError(t('Muddat kiritilmagan'))
      const dl = new Date(f.deadline)
      if (toLocal(task.deadline) !== f.deadline) {
        if (dl <= new Date()) return setError(t("Muddat o'tgan vaqt bo'lmasin."))
        body.deadline = dl.toISOString()
      }
    }
    setBusy(true)
    setError('')
    try {
      onSaved(await patch(`/tasks/${task.id}/`, body))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <Modal title={t('Topshiriqni tahrirlash')} icon={Pencil} onClose={onClose} width={560}>
      <form className="stack" onSubmit={save}>
        <label className="field">
          <span>{t('Sarlavha')}</span>
          <input value={f.title} maxLength={300} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </label>
        <label className="field">
          <span>{t('Topshiriq matni')}</span>
          <textarea rows={6} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>{t('Muhimlik')}</span>
            <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
              {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          {once && (
            <label className="field">
              <span><CalendarClock size={14} /> {t('Muddat')}</span>
              <input type="datetime-local" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} />
            </label>
          )}
        </div>
        <span className="hint">{once
          ? t("Muddat o'zgarsa, hali qabul qilinmagan barcha ijrochilarning muddati ham o'zgaradi. Ijrochilarga botga xabar boradi.")
          : t("Takroriy topshiriqning muddati har davrda avtomatik belgilanadi. Ijrochilarga botga xabar boradi.")}</span>
        {error && <Alert kind="error">{error}</Alert>}
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Pencil />} {t('Saqlash')}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function GivenTaskDetail() {
  const nav = useNavigate()
  const { user } = useAuth()
  const { id } = useParams()
  const [task, setTask] = useState(null)
  const [sum, setSum] = useState(null)
  const [list, setList] = useState(null)
  const [period, setPeriod] = useState('')
  const [filter, setFilter] = useState({ status: '', department: '', search: '', page: 1 })
  const [search, setSearch] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [explain, setExplain] = useState(false)
  const [people, setPeople] = useState(null) // {mode: 'add'|'move'|'remove', assignment?}

  const loadTask = useCallback(() => {
    get(`/tasks/${id}/`).then(setTask).catch((e) => setError(e.status === 404 ? t('Topshiriq topilmadi.') : e.message))
  }, [id])
  const loadSum = useCallback(() => {
    get(`/tasks/${id}/summary/${qs({ period })}`).then((d) => { setSum(d); if (!period && d.period_start) setPeriod(d.period_start) })
  }, [id, period])
  const loadList = useCallback(() => {
    setList(null)
    get(`/task-assignments/${qs({ box: 'given', task: id, period, ...filter })}`).then(setList)
  }, [id, period, filter])

  useEffect(loadTask, [loadTask])
  useEffect(loadSum, [loadSum])
  useEffect(loadList, [loadList])
  useEffect(() => {
    const timer = setTimeout(() => setFilter((f) => (f.search === search ? f : { ...f, search, page: 1 })), 400)
    return () => clearTimeout(timer)
  }, [search])

  if (error && !task) return <Alert kind="error">{error}</Alert>
  if (!task || !sum) return <Skeletons n={3} />

  const s = sum.stats
  const owner = task.created_by === user.id || user.role === 'admin' // kotiba faqat kuzatadi
  const pr = PRIORITIES[task.priority]
  const setF = (patch) => setFilter({ ...filter, page: 1, ...patch })
  const pages = list ? Math.max(1, Math.ceil(list.count / 20)) : 1

  const acceptAll = async () => {
    setConfirm(false)
    setBusy(true)
    try {
      const r = await post(`/tasks/${id}/accept-all/`, { period })
      setMsg(t('{n} ta hisobot qabul qilindi.', { n: r.accepted }))
      loadSum()
      loadList()
      loadTask()
      window.dispatchEvent(new Event('notifications-changed'))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const toggleStop = async () => setTask(await post(`/tasks/${id}/stop/`))
  const remove = async () => {
    setDeleting(false)
    setBusy(true)
    try {
      await del(`/tasks/${id}/`)
      nav('/topshiriqlar?box=given', { replace: true })
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const cards = [
    [t('Jami ijrochi'), s.total, Users, 'tone-teal', ''],
    [t('Qabul qilingan'), s.qabul_qilindi, CircleCheck, 'tone-green', 'qabul_qilindi'],
    [t('Tekshiruvda'), s.bajarildi, ClipboardCheck, 'tone-amber', 'bajarildi'],
    [t('Bajarilmoqda'), s.bajarilmoqda, Hourglass, 'tone-violet', 'bajarilmoqda'],
    [t('Boshlanmagan'), s.yangi, FileText, 'tone-blue', 'yangi'],
    [t("Muddati o'tgan"), s.overdue, AlarmClock, 'tone-red', ''],
  ]

  return (
    <>
      <Link to="/topshiriqlar?box=given" className="back-link"><ChevronLeft /> {t('Men bergan topshiriqlar')}</Link>
      <div className="detail-head">
        <div>
          <h1>{task.title}</h1>
          {task.entered_by && (
            <div className="muted small" style={{ marginBottom: 6 }}>
              {t('Topshiriq berdi')}: <b>{task.created_by_name}</b> · {t('Kiritdi')}: {task.entered_by_name}
            </div>
          )}
          <div className="row">
            <span className={`pill ${pr.tone.replace('tone-', '')}`}>{pr.label}</span>
            <span className="pill gray"><Repeat size={12} /> {RECURRENCES[task.recurrence]}</span>
            {task.deadline && <span className="pill gray"><CalendarClock size={12} /> {fmtDateTime(task.deadline)}</span>}
            {!task.is_active && <span className="pill gray"><Pause size={12} /> {t("To'xtatilgan")}</span>}
          </div>
          <div className="muted small" style={{ marginTop: 8 }}><Users size={13} style={{ verticalAlign: -2 }} /> {task.audience_text}</div>
        </div>
        {owner && <div className="btn-group">
          <button className="btn" onClick={() => setEditing(true)}><Pencil /> {t('Tahrirlash')}</button>
          {(task.recurrence === 'once' || task.is_active) && (
            <button className="btn" onClick={() => setPeople({ mode: 'add' })}><UserPlus /> {t("Ijrochi qo'shish")}</button>
          )}
          <button className="btn danger-outline" disabled={busy} onClick={() => setDeleting(true)}><Trash2 /> {t("O'chirish")}</button>
          {task.recurrence !== 'once' && (
            <button className="btn" onClick={toggleStop}>{task.is_active ? <><Pause /> {t("To'xtatish")}</> : <><Play /> {t('Davom ettirish')}</>}</button>
          )}
          {s.overdue > 0 && (
            <button className="btn danger-outline" onClick={() => setExplain(true)}>
              <FileWarning /> {t("Tushuntirish xati so'rash")} ({s.overdue})
            </button>
          )}
          {s.bajarildi > 0 && (
            <Link className="btn primary" to={`/topshiriqlar/tekshirish?task=${task.id}`}><ClipboardCheck /> {t('Tekshirish')} ({s.bajarildi})</Link>
          )}
          {s.bajarildi > 0 && (
            <button className="btn success" disabled={busy} onClick={() => setConfirm(true)}>
              {busy ? <LoaderCircle className="spin" /> : <CheckCheck />} {t('Hammasini qabul qilish')} ({s.bajarildi})
            </button>
          )}
        </div>}
      </div>

      {msg && <Alert kind="success" style={{ marginBottom: 16 }}>{msg}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}

      {sum.periods.length > 0 && (
        <div className="period-pick">
          <span className="muted small">{t('Davr:')}</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {sum.periods.map((p) => <option key={p} value={p}>{t('{date} dan', { date: fmtDate(p) })}</option>)}
          </select>
        </div>
      )}

      {task.description && <div className="card reason" style={{ marginBottom: 16 }}>{task.description}</div>}

      <div className="card ijro-head">
        <ProgressBar s={s} />
        <div className="ijro-legend">
          <span><i className="ib-done" /> {t('Qabul qilingan')}</span>
          <span><i className="ib-review" /> {t('Tekshiruvda')}</span>
          <span><i /> {t('Ochiq')}</span>
        </div>
      </div>

      <div className="stats auto">
        {cards.map(([label, n, Icon, tone, st]) => (
          <button key={label} type="button" className={`card stat clickable ${filter.status === st && st ? 'selected' : ''}`}
            onClick={() => st && setF({ status: filter.status === st ? '' : st })}>
            <div className={`stat-icon ${tone}`}><Icon /></div>
            <div><div className="num">{n}</div><div className="lbl">{label}</div></div>
          </button>
        ))}
      </div>

      {sum.by_department.length > 1 && (
        <div className="card flush report-block">
          <div className="card-head pad"><h2><Building2 size={19} /> {t("Bo'limlar bo'yicha")}</h2></div>
          <div className="table-wrap">
            <table className="responsive">
              <thead><tr><th>{t("Bo'lim")}</th><th>{t('Jami')}</th><th>{t('Qabul qilingan')}</th><th>{t('Tekshiruvda')}</th><th>{t('Ochiq')}</th><th>{t("Muddati o'tgan")}</th><th /></tr></thead>
              <tbody>
                {sum.by_department.map((d) => (
                  <tr key={d.department_id ?? 'none'} className={String(filter.department) === String(d.department_id ?? 'none') ? 'row-selected' : ''}>
                    <td className="primary-cell"><b>{d.department}</b>
                      <div className="mini-bar"><span style={{ width: `${(100 * d.done) / d.total}%` }} /></div></td>
                    <td data-label={t('Jami')}>{d.total}</td>
                    <td data-label={t('Qabul qilingan')} className="text-success"><b>{d.done}</b></td>
                    <td data-label={t('Tekshiruvda')}>{d.review}</td>
                    <td data-label={t('Ochiq')}>{d.open}</td>
                    <td data-label={t("Muddati o'tgan")} className={d.overdue ? 'text-danger' : ''}>{d.overdue}</td>
                    <td className="actions">
                      <button className="btn ghost sm" onClick={() => setF({ department: String(filter.department) === String(d.department_id ?? 'none') ? '' : (d.department_id ?? 'none') })}>
                        {t("Ko'rish")} <ChevronRight />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="section-title" style={{ marginTop: 8 }}>
        <h2><Users size={19} /> {t('Ijrochilar')} {list && <span className="muted small">({list.count})</span>}</h2>
      </div>
      <div className="filters">
        <div className="input-wrap"><Search /><input placeholder={t('Ijrochini qidirish…')} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select value={filter.status} onChange={(e) => setF({ status: e.target.value })}>
          <option value="">{t('Barcha holatlar')}</option>
          {Object.entries(TASK_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={filter.department} onChange={(e) => setF({ department: e.target.value })}>
          <option value="">{t("Barcha bo'limlar")}</option>
          {sum.by_department.map((d) => <option key={d.department_id ?? 'none'} value={d.department_id ?? 'none'}>{d.department}</option>)}
        </select>
      </div>
      <TaskList items={list?.results} byAssignee empty={t("Bu filtr bo'yicha ijrochi yo'q")}
        actions={owner ? (a) => a.status !== 'qabul_qilindi' && (
          <>
            <button className="btn sm" title={t("Boshqa xodimga o'tkazish")} onClick={() => setPeople({ mode: 'move', assignment: a })}>
              <ArrowRightLeft /> <span className="hide-sm">{t("O'tkazish")}</span>
            </button>
            <button className="btn sm danger-outline" title={t('Topshiriqni qaytarib olish')} onClick={() => setPeople({ mode: 'remove', assignment: a })}>
              <UserMinus /> <span className="hide-sm">{t('Qaytarib olish')}</span>
            </button>
          </>
        ) : undefined} />
      {list && <Pager page={filter.page} pages={pages} total={list.count} onChange={(p) => setFilter({ ...filter, page: p })} />}

      {editing && (
        <EditTask task={task} onClose={() => setEditing(false)}
          onSaved={(tk) => { setTask(tk); setEditing(false); setMsg(t("O'zgarishlar saqlandi, ijrochilarga xabar yuborildi.")); loadList() }} />
      )}
      {people && (
        <AssigneeEdit task={task} mode={people.mode} assignment={people.assignment} onClose={() => setPeople(null)}
          onDone={(text) => {
            setPeople(null); setError(''); setMsg(text); loadSum(); loadList(); loadTask()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }} />
      )}
      {explain && (
        <ExplainRequest
          list={{ task: task.id, period }} endpoint={`/tasks/${task.id}/explain-request/`} body={{ period }}
          onClose={() => setExplain(false)}
          onDone={(r) => { setExplain(false); setError(''); setMsg(explainDoneText(r)) }} />
      )}
      {deleting && (
        <Confirm title={t("Topshiriqni o'chirasizmi?")} kind="danger" icon={Trash2} confirmLabel={t("Ha, o'chirish")}
          text={t("«{title}» butunlay o'chiriladi: {n} ta ijro, yuborilgan hisobotlar va KPI bali ham o'chadi. Tugallanmagan ijrochilarga «bekor qilindi» xabari boradi. Buni qaytarib bo'lmaydi.", { title: task.title, n: s.total })}
          onConfirm={remove} onClose={() => setDeleting(false)} />
      )}
      {confirm && (
        <Confirm title={t('Barcha hisobotlarni qabul qilasizmi?')} kind="success" icon={CheckCheck} confirmLabel={t('Ha, qabul qilish')}
          text={t('Tekshiruvdagi {n} ta hisobot qabul qilinadi va xodimlarga xabar boradi.', { n: s.bajarildi })}
          onConfirm={acceptAll} onClose={() => setConfirm(false)} />
      )}
    </>
  )
}
