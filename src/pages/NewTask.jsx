import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  BadgeCheck, Building2, CalendarClock, Check, ChevronLeft, ClipboardPlus, FileUp, Globe, LoaderCircle, Repeat, Search,
  UserPlus, Users, X,
} from 'lucide-react'
import { get, qs, upload } from '../api'
import { useAuth } from '../auth'
import FilePicker from '../components/FilePicker'
import { Alert } from '../components/ui'
import { PRIORITIES, RECURRENCES, ROLES } from '../labels'

// Ertangi kun 18:00 — muddat uchun boshlang'ich qiymat
function defaultDeadline() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(18, 0, 0, 0)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T18:00`
}

const REC_HINT = {
  once: 'Belgilangan muddatgacha bir marta bajariladi',
  daily: "Har kuni yangi ijro yaratiladi, muddati — shu kun 18:00",
  weekly: 'Har dushanba yangi ijro, muddati — yakshanba 18:00',
  monthly: "Har oyning 1-kuni yangi ijro, muddati — oy oxiri 18:00",
}

export default function NewTask() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [deps, setDeps] = useState([])
  const [f, setF] = useState({ title: '', description: '', priority: 'oddiy', recurrence: 'once', deadline: defaultDeadline() })
  // Kimga: hammaga / bo'limlar / lavozim (rol) / alohida xodimlar — birlashmasi
  const [allStaff, setAllStaff] = useState(false)
  const [selDeps, setSelDeps] = useState(new Set())
  const [selRoles, setSelRoles] = useState(new Set())
  const [people, setPeople] = useState([]) // alohida tanlanganlar: [{id, full_name, ...}]
  const [depQ, setDepQ] = useState('')
  const [q, setQ] = useState('')
  const [found, setFound] = useState([])
  const [count, setCount] = useState(null)
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { get('/departments/?is_active=true&page_size=200').then((d) => setDeps(d.results)) }, [])

  // Xodimni qidirish (serverda, 50 tagacha)
  useEffect(() => {
    if (q.trim().length < 2) return setFound([])
    const t = setTimeout(() => get(`/staff/${qs({ search: q.trim() })}`).then(setFound).catch(() => {}), 300)
    return () => clearTimeout(t)
  }, [q])

  // Nechta xodimga borishi
  useEffect(() => {
    const p = new URLSearchParams()
    if (allStaff) p.set('all_staff', '1')
    selDeps.forEach((d) => p.append('departments', d))
    selRoles.forEach((r) => p.append('roles', r))
    people.forEach((u) => p.append('assignees', u.id))
    if (![...p.keys()].length) return setCount(0)
    const t = setTimeout(() => get(`/tasks/audience-count/?${p}`).then((d) => setCount(d.count)).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [allStaff, selDeps, selRoles, people])

  if (!user.can_assign_tasks) return <Navigate to="/topshiriqlar" replace />

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError('') }
  const toggleIn = (setter, cur, v) => {
    const n = new Set(cur)
    n.has(v) ? n.delete(v) : n.add(v)
    setter(n)
    setError('')
  }
  const addPerson = (u) => {
    if (!people.some((p) => p.id === u.id)) setPeople([...people, u])
    setQ('')
    setFound([])
    setError('')
  }
  const shownDeps = deps.filter((d) => d.name.toLowerCase().includes(depQ.trim().toLowerCase()))
  const roleOpts = Object.entries(ROLES).filter(([k]) => k !== 'admin' && k !== 'bosh_vrach')

  const submit = async (e) => {
    e.preventDefault()
    if (!count) return setError("Kimga berilishini tanlang: hammaga, bo'lim, lavozim yoki xodim.")
    setBusy(true)
    setError('')
    try {
      await upload('/tasks/', {
        ...f,
        deadline: f.recurrence === 'once' && f.deadline ? new Date(f.deadline).toISOString() : '',
        all_staff: allStaff ? 'true' : '',
        departments: [...selDeps],
        roles: [...selRoles],
        assignees: people.map((u) => u.id),
        files,
      })
      nav('/topshiriqlar?box=given', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/topshiriqlar" className="back-link"><ChevronLeft /> Topshiriqlar</Link>
      <div className="page-head">
        <div><h1>Topshiriq berish</h1><div className="sub">Xodimlarga yangi topshiriq</div></div>
        <Link className="btn soft" to="/topshiriqlar/fayldan"><FileUp /> Word ijro rejasidan yuklash</Link>
      </div>
      <form className="new-task-grid" onSubmit={submit}>
        <div className="card stack">
          <label className="field">
            <span>Sarlavha</span>
            <input value={f.title} onChange={set('title')} required maxLength={300} placeholder="Masalan: Oylik hisobotni tayyorlash" />
          </label>
          <label className="field">
            <span>Topshiriq matni</span>
            <textarea rows={5} value={f.description} onChange={set('description')} placeholder="Nima qilish kerakligini batafsil yozing…" />
          </label>
          <div className="field">
            <span>Muhimlik darajasi</span>
            <div className="segmented">
              {Object.entries(PRIORITIES).map(([k, v]) => (
                <button type="button" key={k} className={`seg-${k} ${f.priority === k ? 'on' : ''}`} onClick={() => setF({ ...f, priority: k })}>
                  <span className="seg-dot" />{v.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span><Repeat size={15} style={{ verticalAlign: -2 }} /> Takrorlanishi</span>
            <div className="segmented">
              {Object.entries(RECURRENCES).map(([k, v]) => (
                <button type="button" key={k} className={f.recurrence === k ? 'on' : ''} onClick={() => setF({ ...f, recurrence: k })}>{v}</button>
              ))}
            </div>
            <span className="hint">{REC_HINT[f.recurrence]}</span>
          </div>
          {f.recurrence === 'once' && (
            <label className="field">
              <span><CalendarClock size={15} style={{ verticalAlign: -2 }} /> Muddat</span>
              <input type="datetime-local" value={f.deadline} onChange={set('deadline')} required />
            </label>
          )}
          <div className="field">
            <span>Fayllar</span>
            <FilePicker files={files} onChange={setFiles} />
          </div>
        </div>

        <div className="card stack picker-card">
          <div className="card-head">
            <h2><Users size={19} /> Kimga</h2>
            <span className={`pill ${count ? 'teal' : 'gray'}`}>{count == null ? '…' : `${count} ta xodim`}</span>
          </div>

          <label className={`aud-all ${allStaff ? 'on' : ''}`}>
            <input type="checkbox" checked={allStaff} onChange={(e) => { setAllStaff(e.target.checked); setError('') }} />
            <span className="p-check"><Check /></span>
            <Globe size={18} />
            <span><b>Barcha xodimlarga</b><small>Muassasadagi barcha faol xodimlar</small></span>
          </label>

          {!allStaff && (
            <>
              <div className="aud-block">
                <div className="aud-title"><Building2 size={15} /> Bo'limlar {selDeps.size > 0 && <span className="pill teal">{selDeps.size}</span>}</div>
                {deps.length > 8 && (
                  <div className="input-wrap"><Search /><input placeholder="Bo'limni qidirish…" value={depQ} onChange={(e) => setDepQ(e.target.value)} /></div>
                )}
                <div className="chip-select">
                  {shownDeps.map((d) => (
                    <button type="button" key={d.id} className={selDeps.has(d.id) ? 'on' : ''} onClick={() => toggleIn(setSelDeps, selDeps, d.id)}>
                      {selDeps.has(d.id) && <Check size={14} />}{d.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="aud-block">
                <div className="aud-title"><BadgeCheck size={15} /> Lavozim (rol) bo'yicha {selRoles.size > 0 && <span className="pill teal">{selRoles.size}</span>}</div>
                <div className="chip-select">
                  {roleOpts.map(([k, v]) => (
                    <button type="button" key={k} className={selRoles.has(k) ? 'on' : ''} onClick={() => toggleIn(setSelRoles, selRoles, k)}>
                      {selRoles.has(k) && <Check size={14} />}{v}
                    </button>
                  ))}
                </div>
                <span className="hint">Masalan: «Bo'lim boshlig'i» — barcha bo'lim boshliqlariga</span>
              </div>

              <div className="aud-block">
                <div className="aud-title"><UserPlus size={15} /> Alohida xodimlar {people.length > 0 && <span className="pill teal">{people.length}</span>}</div>
                <div className="search-pop">
                  <div className="input-wrap"><Search /><input placeholder="Ism yoki lavozim bo'yicha qidiring…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
                  {found.length > 0 && (
                    <div className="search-results card">
                      {found.map((u) => (
                        <button type="button" key={u.id} className="person" onClick={() => addPerson(u)}>
                          <span className="p-info">
                            <b>{u.full_name || u.username}</b>
                            <small>{u.position || u.role_display}{u.department_name ? ` · ${u.department_name}` : ''}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {q.trim().length >= 2 && !found.length && <div className="muted small" style={{ padding: '6px 2px' }}>Topilmadi</div>}
                </div>
                {people.length > 0 && (
                  <div className="picked">
                    {people.map((u) => (
                      <span key={u.id} className="picked-chip">{u.full_name || u.username}
                        <button type="button" onClick={() => setPeople(people.filter((p) => p.id !== u.id))} aria-label="Olib tashlash"><X /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          {f.recurrence !== 'once' && (selDeps.size > 0 || selRoles.size > 0 || allStaff) && (
            <span className="hint">Takroriy topshiriq: bo'limga yoki lavozimga keyin qo'shilgan xodimlar ham keyingi davrdan oladi.</span>
          )}
        </div>

        <div className="form-foot">
          {error && <Alert kind="error">{error}</Alert>}
          <div className="btn-group">
            <Link className="btn" to="/topshiriqlar">Bekor qilish</Link>
            <button className="btn primary lg" disabled={busy}>
              {busy ? <LoaderCircle className="spin" /> : <ClipboardPlus />} Topshiriq berish
            </button>
          </div>
        </div>
      </form>
    </>
  )
}
