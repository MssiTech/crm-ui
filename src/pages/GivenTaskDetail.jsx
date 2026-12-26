import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlarmClock, ArrowRightLeft, Building2, CalendarClock, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, ClipboardCheck,
  FileText, FileWarning, Hourglass, LoaderCircle, Paperclip, Pause, Pencil, Play, Repeat, RotateCcw, Search, Send, Trash2, Undo2, UserMinus,
  UserPlus, Users, X,
} from 'lucide-react'
import Pager from '../components/Pager'
import { del, download, get, patch, post, qs, upload } from '../api'
import FilePicker from '../components/FilePicker'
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

// Ertangi kun 18:00 — bir martalikka o'tkazilganda muddat uchun boshlang'ich qiymat
function tomorrow18() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(18, 0, 0, 0)
  return toLocal(d.toISOString())
}

const REC_HINT = {
  once: 'Belgilangan muddatgacha bir marta bajariladi',
  daily: "Har kuni yangi ijro yaratiladi, muddati — shu kun 18:00",
  weekly: 'Har dushanba yangi ijro, muddati — yakshanba 18:00',
  monthly: "Har oyning 1-kuni yangi ijro, muddati — oy oxiri 18:00",
}

// Rahbar topshiriqni tahrirlaydi: sarlavha, matn, muhimlik, takrorlanish turi va muddat (bir martalikda).
// Ijrochilarga botga xabar boradi.
function EditTask({ task, onSaved, onClose }) {
  const [f, setF] = useState({
    title: task.title, description: task.description || '', priority: task.priority, recurrence: task.recurrence,
    deadline: task.deadline ? toLocal(task.deadline) : tomorrow18(),
  })
  const [newFiles, setNewFiles] = useState([])
  const [removed, setRemoved] = useState([]) // olib tashlanadigan mavjud fayllar id lari
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const once = f.recurrence === 'once'
  const recChanged = f.recurrence !== task.recurrence
  const toggleRemove = (id) => setRemoved((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]))
  const save = async (e) => {
    e.preventDefault()
    if (!f.title.trim()) return setError(t("Sarlavha bo'sh"))
    const body = { title: f.title.trim(), description: f.description, priority: f.priority }
    if (recChanged) body.recurrence = f.recurrence
    if (once) {
      if (!f.deadline) return setError(t('Muddat kiritilmagan'))
      const dl = new Date(f.deadline)
      if (recChanged || toLocal(task.deadline) !== f.deadline) {
        if (dl <= new Date()) return setError(t("Muddat o'tgan vaqt bo'lmasin."))
        body.deadline = dl.toISOString()
      }
    }
    const textChanged = body.title !== task.title || body.description !== (task.description || '')
      || body.priority !== task.priority || recChanged || 'deadline' in body
    setBusy(true)
    setError('')
    try {
      let saved = await patch(`/tasks/${task.id}/`, body)
      if (newFiles.length || removed.length) {
        // matn ham o'zgargan bo'lsa ijrochilarga bitta («o'zgartirildi») xabar yetadi
        saved = await upload(`/tasks/${task.id}/files/`, { files: newFiles, remove: removed, notify: textChanged ? '0' : '1' })
      }
      onSaved(saved)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <Modal title={t('Topshiriqni tahrirlash')} icon={Pencil} onClose={onClose} width={600}>
      <form className="stack" onSubmit={save}>
        <label className="field">
          <span>{t('Sarlavha')}</span>
          <input value={f.title} maxLength={300} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </label>
        <label className="field">
          <span>{t('Topshiriq matni')}</span>
          <textarea rows={5} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </label>
        <div className="field">
          <span><Repeat size={14} /> {t('Takrorlanishi')}</span>
          <div className="segmented">
            {Object.entries(RECURRENCES).map(([k, v]) => (
              <button type="button" key={k} className={f.recurrence === k ? 'on' : ''} onClick={() => setF({ ...f, recurrence: k })}>{v}</button>
            ))}
          </div>
          <span className="hint">{t(REC_HINT[f.recurrence])}</span>
        </div>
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
              <input type="datetime-local" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} required />
            </label>
          )}
        </div>
        <div className="field edit-report">
          <span><Paperclip size={14} /> {t('Fayllar')}</span>
          {task.files?.length > 0 && (
            <ul className="file-list" style={{ marginBottom: 8 }}>
              {task.files.map((fl) => {
                const off = removed.includes(fl.id)
                return (
                  <li key={fl.id} className={off ? 'removed' : ''}>
                    <Paperclip size={14} />
                    <button type="button" className="fname link-btn" style={{ textAlign: 'left' }}
                      onClick={() => download(fl.url, fl.name).catch((x) => setError(x.message))}>{fl.name}</button>
                    <button type="button" className="btn ghost sm icon" aria-label={off ? t('Qaytarish') : t('Olib tashlash')}
                      title={off ? t('Qaytarish') : t('Olib tashlash')} onClick={() => toggleRemove(fl.id)}>
                      {off ? <Undo2 /> : <X />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <FilePicker files={newFiles} onChange={setNewFiles} label={t("Fayl qo'shish")} />
          <span className="hint">{t("Har bir fayl 10 MB gacha. Yangi fayl qo'shilsa, ijrochilarga xabar boradi.")}</span>
        </div>
        <span className="hint">{recChanged
          ? t("Takrorlanish turi o'zgaradi: tugallanmagan ijrolar yangi jadvalga o'tadi (muddati ham), qabul qilingan va tekshiruvdagilar o'zgarmaydi. Ijrochilarga botga xabar boradi.")
          : once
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

// Arxivdagi bir martalik topshiriqni yangi muddat bilan qayta yuborish — yangi topshiriq yaratiladi, eskisi arxivda qoladi
function ResendTask({ task, onDone, onClose }) {
  const [deadline, setDeadline] = useState(tomorrow18())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const send = async (e) => {
    e.preventDefault()
    const dl = new Date(deadline)
    if (!deadline || dl <= new Date()) return setError(t("Yangi muddat kelajakdagi vaqt bo'lsin."))
    setBusy(true)
    setError('')
    try {
      onDone(await post(`/tasks/${task.id}/resend/`, { deadline: dl.toISOString() }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <Modal title={t('Qaytib yuborish')} icon={RotateCcw} onClose={onClose} width={480}>
      <form className="stack" onSubmit={send}>
        <p className="muted">{t("«{title}» yangi topshiriq bo'lib o'sha ijrochilarga qayta yuboriladi (matn, hamkorlar va fayllar bilan). Eskisi o'zgarmaydi va arxivda qoladi.", { title: task.title })}</p>
        <label className="field">
          <span><CalendarClock size={14} /> {t('Yangi muddat')}</span>
          <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} required autoFocus />
        </label>
        {error && <Alert kind="error">{error}</Alert>}
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Send />} {t('Qaytib yuborish')}</button>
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
  const [urlParams] = useSearchParams()
  const [period, setPeriod] = useState(urlParams.get('period') || '') // arxivdan ochilganda — o'sha davr
  const [filter, setFilter] = useState({ status: '', department: '', search: '', page: 1 })
  const [search, setSearch] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [stopping, setStopping] = useState(false) // bir martalikni to'xtatishdan oldin so'raladi
  const [resending, setResending] = useState(false)
  const [explain, setExplain] = useState(false)
  const [people, setPeople] = useState(null) // {mode: 'add'|'move'|'remove', assignment?}
  // «Bo'limlar bo'yicha» jadvali sukut bo'yicha yopiq (ochilsa — sahifalashda yana yopiladi),
  // rahbar har safar ijrochilargacha aylantirmasin
  const [depOpen, setDepOpen] = useState(false)
  const [jump, setJump] = useState(0)
  const listRef = useRef(null)
  useEffect(() => {
    if (jump) listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [jump])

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
  // Ijrochilar ro'yxatiga o'tish: bo'limlar jadvali yopiladi va ekran ro'yxat boshiga suriladi
  const toList = () => { setDepOpen(false); setJump((n) => n + 1) }
  const goPage = (p) => { setFilter({ ...filter, page: p }); toList() }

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
  const toggleStop = async () => {
    setStopping(false)
    try {
      setTask(await post(`/tasks/${id}/stop/`))
      loadSum(); loadList()
    } catch (e) {
      setError(e.message)
    }
  }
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
          {task.is_active && s.total - s.qabul_qilindi > 0 && (
            <>
              <button className="btn" onClick={() => setPeople({ mode: 'move' })}><ArrowRightLeft /> {t("O'tkazish")}</button>
              <button className="btn danger-outline" onClick={() => setPeople({ mode: 'remove' })}><UserMinus /> {t('Qaytarib olish')}</button>
            </>
          )}
          <button className="btn" onClick={() => setEditing(true)}><Pencil /> {t('Tahrirlash')}</button>
          {task.is_active && (
            <button className="btn" onClick={() => setPeople({ mode: 'add' })}><UserPlus /> {t("Ijrochi qo'shish")}</button>
          )}
          <button className="btn danger-outline" disabled={busy} onClick={() => setDeleting(true)}><Trash2 /> {t("O'chirish")}</button>
          {task.is_active
            ? <button className="btn" onClick={() => (task.recurrence === 'once' ? setStopping(true) : toggleStop())}><Pause /> {t("To'xtatish")}</button>
            : <button className="btn" onClick={toggleStop}><Play /> {t('Davom ettirish')}</button>}
          {task.recurrence === 'once' && (!task.is_active || (s.total > 0 && s.qabul_qilindi === s.total)) && (
            <button className="btn primary" onClick={() => setResending(true)}><RotateCcw /> {t('Qaytib yuborish')}</button>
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
          <div className="card-head pad" style={depOpen ? undefined : { paddingBottom: 16, marginBottom: 0 }}>
            <h2><Building2 size={19} /> {t("Bo'limlar bo'yicha")} <span className="muted small">({sum.by_department.length})</span></h2>
            <button type="button" className="btn ghost sm" aria-expanded={depOpen} onClick={() => setDepOpen(!depOpen)}>
              {depOpen ? t('Yopish') : t('Ochish')}
              <ChevronDown style={{ transform: depOpen ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
            </button>
          </div>
          {depOpen && <div className="table-wrap">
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
                      <button className="btn ghost sm" onClick={() => {
                        const same = String(filter.department) === String(d.department_id ?? 'none')
                        setF({ department: same ? '' : (d.department_id ?? 'none') })
                        if (!same) toList()
                      }}>
                        {t("Ko'rish")} <ChevronRight />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
        </div>
      )}

      <div className="section-title" ref={listRef} style={{ marginTop: 8, scrollMarginTop: 16 }}>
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
      <TaskList items={list?.results} byAssignee empty={t("Bu filtr bo'yicha ijrochi yo'q")} />
      {list && <Pager page={filter.page} pages={pages} total={list.count} onChange={goPage} />}

      {editing && (
        <EditTask task={task} onClose={() => setEditing(false)}
          onSaved={(tk) => {
            const recChanged = tk.recurrence !== task.recurrence
            setTask(tk); setEditing(false); setMsg(t("O'zgarishlar saqlandi, ijrochilarga xabar yuborildi."))
            // tur o'zgarsa — davrlar ham o'zgaradi: joriy davrdan qayta yuklanadi
            if (recChanged && period) setPeriod('')
            else { loadSum(); loadList() }
          }} />
      )}
      {people && (
        <AssigneeEdit task={task} mode={people.mode} assignment={people.assignment} period={period} onClose={() => setPeople(null)}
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
      {stopping && (
        <Confirm title={t("Topshiriqni to'xtatasizmi?")} kind="danger" icon={Pause} confirmLabel={t("Ha, to'xtatish")}
          text={t("«{title}» to'xtatiladi va arxivga o'tadi: ijrochilarga ko'rinmaydi, ularga «to'xtatildi» xabari boradi. Keyin «Davom ettirish» yoki yangi muddat bilan «Qaytib yuborish» mumkin.", { title: task.title })}
          onConfirm={toggleStop} onClose={() => setStopping(false)} />
      )}
      {resending && (
        <ResendTask task={task} onClose={() => setResending(false)}
          onDone={(nt) => { setResending(false); nav(`/topshiriqlar/berilgan/${nt.id}`) }} />
      )}
      {confirm && (
        <Confirm title={t('Barcha hisobotlarni qabul qilasizmi?')} kind="success" icon={CheckCheck} confirmLabel={t('Ha, qabul qilish')}
          text={t('Tekshiruvdagi {n} ta hisobot qabul qilinadi va xodimlarga xabar boradi.', { n: s.bajarildi })}
          onConfirm={acceptAll} onClose={() => setConfirm(false)} />
      )}
    </>
  )
}
