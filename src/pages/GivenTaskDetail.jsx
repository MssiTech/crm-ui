import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlarmClock, Building2, CalendarClock, CheckCheck, ChevronLeft, ChevronRight, CircleCheck, ClipboardCheck,
  FileText, Hourglass, LoaderCircle, Pause, Play, Repeat, Search, Users,
} from 'lucide-react'
import { get, post, qs } from '../api'
import { ProgressBar } from '../components/GivenTaskList'
import { Confirm } from '../components/Modal'
import TaskList from '../components/TaskList'
import { Alert, Skeletons } from '../components/ui'
import { fmtDate, fmtDateTime, PRIORITIES, RECURRENCES, TASK_STATUSES } from '../labels'

export default function GivenTaskDetail() {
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

  const loadTask = useCallback(() => {
    get(`/tasks/${id}/`).then(setTask).catch((e) => setError(e.status === 404 ? 'Topshiriq topilmadi.' : e.message))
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
    const t = setTimeout(() => setFilter((f) => (f.search === search ? f : { ...f, search, page: 1 })), 400)
    return () => clearTimeout(t)
  }, [search])

  if (error && !task) return <Alert kind="error">{error}</Alert>
  if (!task || !sum) return <Skeletons n={3} />

  const s = sum.stats
  const pr = PRIORITIES[task.priority]
  const setF = (patch) => setFilter({ ...filter, page: 1, ...patch })
  const pages = list ? Math.max(1, Math.ceil(list.count / 20)) : 1

  const acceptAll = async () => {
    setConfirm(false)
    setBusy(true)
    try {
      const r = await post(`/tasks/${id}/accept-all/`, { period })
      setMsg(`${r.accepted} ta hisobot qabul qilindi.`)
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

  const cards = [
    ['Jami ijrochi', s.total, Users, 'tone-teal', ''],
    ['Qabul qilingan', s.qabul_qilindi, CircleCheck, 'tone-green', 'qabul_qilindi'],
    ['Tekshiruvda', s.bajarildi, ClipboardCheck, 'tone-amber', 'bajarildi'],
    ['Bajarilmoqda', s.bajarilmoqda, Hourglass, 'tone-violet', 'bajarilmoqda'],
    ['Boshlanmagan', s.yangi, FileText, 'tone-blue', 'yangi'],
    ["Muddati o'tgan", s.overdue, AlarmClock, 'tone-red', ''],
  ]

  return (
    <>
      <Link to="/topshiriqlar?box=given" className="back-link"><ChevronLeft /> Men bergan topshiriqlar</Link>
      <div className="detail-head">
        <div>
          <h1>{task.title}</h1>
          <div className="row">
            <span className={`pill ${pr.tone.replace('tone-', '')}`}>{pr.label}</span>
            <span className="pill gray"><Repeat size={12} /> {RECURRENCES[task.recurrence]}</span>
            {task.deadline && <span className="pill gray"><CalendarClock size={12} /> {fmtDateTime(task.deadline)}</span>}
            {!task.is_active && <span className="pill gray"><Pause size={12} /> To'xtatilgan</span>}
          </div>
          <div className="muted small" style={{ marginTop: 8 }}><Users size={13} style={{ verticalAlign: -2 }} /> {task.audience_text}</div>
        </div>
        <div className="btn-group">
          {task.recurrence !== 'once' && (
            <button className="btn" onClick={toggleStop}>{task.is_active ? <><Pause /> To'xtatish</> : <><Play /> Davom ettirish</>}</button>
          )}
          {s.bajarildi > 0 && (
            <button className="btn success" disabled={busy} onClick={() => setConfirm(true)}>
              {busy ? <LoaderCircle className="spin" /> : <CheckCheck />} Hammasini qabul qilish ({s.bajarildi})
            </button>
          )}
        </div>
      </div>

      {msg && <Alert kind="success" style={{ marginBottom: 16 }}>{msg}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}

      {sum.periods.length > 0 && (
        <div className="period-pick">
          <span className="muted small">Davr:</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {sum.periods.map((p) => <option key={p} value={p}>{fmtDate(p)} dan</option>)}
          </select>
        </div>
      )}

      {task.description && <div className="card reason" style={{ marginBottom: 16 }}>{task.description}</div>}

      <div className="card ijro-head">
        <ProgressBar s={s} />
        <div className="ijro-legend">
          <span><i className="ib-done" /> Qabul qilingan</span>
          <span><i className="ib-review" /> Tekshiruvda</span>
          <span><i /> Ochiq</span>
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
          <div className="card-head pad"><h2><Building2 size={19} /> Bo'limlar bo'yicha</h2></div>
          <div className="table-wrap">
            <table className="responsive">
              <thead><tr><th>Bo'lim</th><th>Jami</th><th>Qabul qilingan</th><th>Tekshiruvda</th><th>Ochiq</th><th>Muddati o'tgan</th><th /></tr></thead>
              <tbody>
                {sum.by_department.map((d) => (
                  <tr key={d.department_id ?? 'none'} className={String(filter.department) === String(d.department_id ?? 'none') ? 'row-selected' : ''}>
                    <td className="primary-cell"><b>{d.department}</b>
                      <div className="mini-bar"><span style={{ width: `${(100 * d.done) / d.total}%` }} /></div></td>
                    <td data-label="Jami">{d.total}</td>
                    <td data-label="Qabul qilingan" className="text-success"><b>{d.done}</b></td>
                    <td data-label="Tekshiruvda">{d.review}</td>
                    <td data-label="Ochiq">{d.open}</td>
                    <td data-label="Muddati o'tgan" className={d.overdue ? 'text-danger' : ''}>{d.overdue}</td>
                    <td className="actions">
                      <button className="btn ghost sm" onClick={() => setF({ department: String(filter.department) === String(d.department_id ?? 'none') ? '' : (d.department_id ?? 'none') })}>
                        Ko'rish <ChevronRight />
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
        <h2><Users size={19} /> Ijrochilar {list && <span className="muted small">({list.count})</span>}</h2>
      </div>
      <div className="filters">
        <div className="input-wrap"><Search /><input placeholder="Ijrochini qidirish…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select value={filter.status} onChange={(e) => setF({ status: e.target.value })}>
          <option value="">Barcha holatlar</option>
          {Object.entries(TASK_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={filter.department} onChange={(e) => setF({ department: e.target.value })}>
          <option value="">Barcha bo'limlar</option>
          {sum.by_department.map((d) => <option key={d.department_id ?? 'none'} value={d.department_id ?? 'none'}>{d.department}</option>)}
        </select>
      </div>
      <TaskList items={list?.results} byAssignee empty="Bu filtr bo'yicha ijrochi yo'q" />
      {list && pages > 1 && (
        <div className="pager">
          <button className="btn sm" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}><ChevronLeft /> Oldingi</button>
          <span className="muted small">{filter.page} / {pages}</span>
          <button className="btn sm" disabled={filter.page >= pages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Keyingi <ChevronRight /></button>
        </div>
      )}

      {confirm && (
        <Confirm title="Barcha hisobotlarni qabul qilasizmi?" kind="success" icon={CheckCheck} confirmLabel="Ha, qabul qilish"
          text={`Tekshiruvdagi ${s.bajarildi} ta hisobot qabul qilinadi va xodimlarga xabar boradi.`}
          onConfirm={acceptAll} onClose={() => setConfirm(false)} />
      )}
    </>
  )
}
