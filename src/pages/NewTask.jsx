import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  BriefcaseBusiness, CalendarClock, Check, ChevronLeft, ClipboardPlus, FileUp, Globe, HeartPulse, LoaderCircle, Repeat,
  Search, Stethoscope, UserPlus, Users, X,
} from 'lucide-react'
import { get, qs, upload } from '../api'
import { useAuth } from '../auth'
import FilePicker from '../components/FilePicker'
import { Alert } from '../components/ui'
import { PRIORITIES, RECURRENCES } from '../labels'
import { t } from '../i18n'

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

const GROUP_ICON = { mamuriy: BriefcaseBusiness, bolim_boshligi: Stethoscope, katta_hamshira: HeartPulse }
const personLine = (u) => `${u.position || u.role_display || ''}${u.department_name ? ` · ${u.department_name}` : ''}`

export default function NewTask() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ title: '', description: '', priority: 'oddiy', recurrence: 'once', deadline: defaultDeadline() })
  // Kimga: hammaga / butun guruh (ma'muriy, bo'lim boshliqlari, katta hamshiralar) / alohida xodimlar — birlashmasi
  const [allStaff, setAllStaff] = useState(false)
  const [groups, setGroups] = useState([]) // [{key, label, roles, count}]
  const [tab, setTab] = useState('mamuriy')
  const [members, setMembers] = useState({}) // guruh -> xodimlar ro'yxati
  const [memberQ, setMemberQ] = useState('')
  const [selGroups, setSelGroups] = useState(new Set()) // butun guruhga
  const [people, setPeople] = useState([]) // alohida tanlanganlar: [{id, full_name, ...}]
  const [q, setQ] = useState('')
  const [found, setFound] = useState([])
  const [count, setCount] = useState(null)
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { get('/staff/groups/').then(setGroups).catch(() => {}) }, [])
  useEffect(() => {
    if (members[tab]) return
    get(`/staff/${qs({ group: tab })}`).then((list) => setMembers((m) => ({ ...m, [tab]: list }))).catch(() => {})
  }, [tab, members])
  const selRoles = new Set(groups.filter((g) => selGroups.has(g.key)).flatMap((g) => g.roles))

  // Xodimni qidirish (serverda, 50 tagacha)
  useEffect(() => {
    if (q.trim().length < 2) return setFound([])
    const timer = setTimeout(() => get(`/staff/${qs({ search: q.trim() })}`).then(setFound).catch(() => {}), 300)
    return () => clearTimeout(timer)
  }, [q])

  // Nechta xodimga borishi
  useEffect(() => {
    const p = new URLSearchParams()
    if (allStaff) p.set('all_staff', '1')
    groups.filter((g) => selGroups.has(g.key)).forEach((g) => g.roles.forEach((r) => p.append('roles', r)))
    people.forEach((u) => p.append('assignees', u.id))
    if (![...p.keys()].length) return setCount(0)
    const timer = setTimeout(() => get(`/tasks/audience-count/?${p}`).then((d) => setCount(d.count)).catch(() => {}), 250)
    return () => clearTimeout(timer)
  }, [allStaff, selGroups, groups, people])

  if (!user.can_assign_tasks) return <Navigate to="/topshiriqlar" replace />

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError('') }
  const toggleGroup = (key) => {
    const n = new Set(selGroups)
    n.has(key) ? n.delete(key) : n.add(key)
    setSelGroups(n)
    setError('')
  }
  const picked = (u) => people.some((p) => p.id === u.id)
  const togglePerson = (u) => {
    setPeople(picked(u) ? people.filter((p) => p.id !== u.id) : [...people, u])
    setError('')
  }
  const addPerson = (u) => {
    if (!picked(u)) setPeople([...people, u])
    setQ('')
    setFound([])
    setError('')
  }
  const inGroup = (u) => selRoles.has(u.role) // butun guruh tanlangan — xodim baribir oladi
  const cur = groups.find((g) => g.key === tab)
  const mq = memberQ.trim().toLowerCase()
  const shown = (members[tab] || []).filter((u) => !mq || `${u.full_name} ${personLine(u)}`.toLowerCase().includes(mq))

  const submit = async (e) => {
    e.preventDefault()
    if (!count) return setError(t('Kimga berilishini tanlang: hammaga, guruhga yoki xodimni.'))
    setBusy(true)
    setError('')
    try {
      await upload('/tasks/', {
        ...f,
        deadline: f.recurrence === 'once' && f.deadline ? new Date(f.deadline).toISOString() : '',
        all_staff: allStaff ? 'true' : '',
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
      <Link to="/topshiriqlar" className="back-link"><ChevronLeft /> {t('Topshiriqlar')}</Link>
      <div className="page-head">
        <div><h1>{t('Topshiriq berish')}</h1><div className="sub">{t('Xodimlarga yangi topshiriq')}</div></div>
        <Link className="btn soft" to="/topshiriqlar/fayldan"><FileUp /> {t('Word ijro rejasidan yuklash')}</Link>
      </div>
      <form className="new-task-grid" onSubmit={submit}>
        <div className="card stack">
          <label className="field">
            <span>{t('Sarlavha')}</span>
            <input value={f.title} onChange={set('title')} required maxLength={300} placeholder={t('Masalan: Oylik hisobotni tayyorlash')} />
          </label>
          <label className="field">
            <span>{t('Topshiriq matni')}</span>
            <textarea rows={5} value={f.description} onChange={set('description')} placeholder={t('Nima qilish kerakligini batafsil yozing…')} />
          </label>
          <div className="field">
            <span>{t('Muhimlik darajasi')}</span>
            <div className="segmented">
              {Object.entries(PRIORITIES).map(([k, v]) => (
                <button type="button" key={k} className={`seg-${k} ${f.priority === k ? 'on' : ''}`} onClick={() => setF({ ...f, priority: k })}>
                  <span className="seg-dot" />{v.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span><Repeat size={15} style={{ verticalAlign: -2 }} /> {t('Takrorlanishi')}</span>
            <div className="segmented">
              {Object.entries(RECURRENCES).map(([k, v]) => (
                <button type="button" key={k} className={f.recurrence === k ? 'on' : ''} onClick={() => setF({ ...f, recurrence: k })}>{v}</button>
              ))}
            </div>
            <span className="hint">{t(REC_HINT[f.recurrence])}</span>
          </div>
          {f.recurrence === 'once' && (
            <label className="field">
              <span><CalendarClock size={15} style={{ verticalAlign: -2 }} /> {t('Muddat')}</span>
              <input type="datetime-local" value={f.deadline} onChange={set('deadline')} required />
            </label>
          )}
          <div className="field">
            <span>{t('Fayllar')}</span>
            <FilePicker files={files} onChange={setFiles} />
          </div>
        </div>

        <div className="card stack picker-card">
          <div className="card-head">
            <h2><Users size={19} /> {t('Kimga')}</h2>
            <span className={`pill ${count ? 'teal' : 'gray'}`}>{count == null ? '…' : t('{n} ta xodim', { n: count })}</span>
          </div>

          <label className={`aud-all ${allStaff ? 'on' : ''}`}>
            <input type="checkbox" checked={allStaff} onChange={(e) => { setAllStaff(e.target.checked); setError('') }} />
            <span className="p-check"><Check /></span>
            <Globe size={18} />
            <span><b>{t('Barcha xodimlarga')}</b><small>{t('Muassasadagi barcha faol xodimlar')}</small></span>
          </label>

          {!allStaff && (
            <>
              <div className="aud-block">
                <div className="aud-groups" role="tablist">
                  {groups.map((g) => {
                    const Icon = GROUP_ICON[g.key] || Users
                    return (
                      <button type="button" role="tab" key={g.key} aria-selected={tab === g.key}
                        className={`aud-group ${tab === g.key ? 'active' : ''} ${selGroups.has(g.key) ? 'whole' : ''}`}
                        onClick={() => { setTab(g.key); setMemberQ('') }}>
                        <Icon size={18} />
                        <span className="aud-group-name">{g.label}</span>
                        <span className="aud-group-n">{selGroups.has(g.key) ? <Check size={13} /> : null}{g.count}</span>
                      </button>
                    )
                  })}
                </div>
                {cur && (
                  <div className="aud-members">
                    <label className={`aud-whole ${selGroups.has(cur.key) ? 'on' : ''}`}>
                      <input type="checkbox" checked={selGroups.has(cur.key)} onChange={() => toggleGroup(cur.key)} />
                      <span className="p-check"><Check /></span>
                      <span><b>{t('Butun guruhga — {name}', { name: cur.label })}</b>
                        <small>{t('{n} ta xodim; keyin qo\'shilganlar ham oladi', { n: cur.count })}</small></span>
                    </label>
                    {!selGroups.has(cur.key) && (
                      <>
                        <div className="input-wrap"><Search /><input placeholder={t('Guruh ichidan qidirish…')} value={memberQ} onChange={(e) => setMemberQ(e.target.value)} /></div>
                        <div className="aud-list">
                          {!members[tab] ? <div className="muted small aud-empty"><LoaderCircle className="spin" size={14} /> {t('Yuklanmoqda…')}</div>
                            : !shown.length ? <div className="muted small aud-empty">{t('Topilmadi')}</div>
                              : shown.map((u) => (
                                <label key={u.id} className={`aud-person ${picked(u) ? 'on' : ''}`}>
                                  <input type="checkbox" checked={picked(u)} onChange={() => togglePerson(u)} />
                                  <span className="p-check"><Check /></span>
                                  <span className="p-info"><b>{u.full_name || u.username}</b><small>{personLine(u)}</small></span>
                                </label>
                              ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="aud-block">
                <div className="aud-title"><UserPlus size={15} /> {t('Xodimni qidirish')}</div>
                <div className="search-pop">
                  <div className="input-wrap"><Search /><input placeholder={t("Ism yoki lavozim bo'yicha qidiring…")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
                  {found.length > 0 && (
                    <div className="search-results card">
                      {found.map((u) => (
                        <button type="button" key={u.id} className="person" onClick={() => addPerson(u)}>
                          <span className="p-info">
                            <b>{u.full_name || u.username}</b>
                            <small>{personLine(u)}</small>
                          </span>
                          {(picked(u) || inGroup(u)) && <Check size={16} className="text-success" />}
                        </button>
                      ))}
                    </div>
                  )}
                  {q.trim().length >= 2 && !found.length && <div className="muted small" style={{ padding: '6px 2px' }}>{t('Topilmadi')}</div>}
                </div>
              </div>

              {(selGroups.size > 0 || people.length > 0) && (
                <div className="aud-block">
                  <div className="aud-title"><Check size={15} /> {t('Tanlanganlar')}</div>
                  <div className="picked">
                    {groups.filter((g) => selGroups.has(g.key)).map((g) => (
                      <span key={g.key} className="picked-chip group">{t('Butun guruh: {name}', { name: g.label })}
                        <button type="button" onClick={() => toggleGroup(g.key)} aria-label={t('Olib tashlash')}><X /></button>
                      </span>
                    ))}
                    {people.map((u) => (
                      <span key={u.id} className="picked-chip">{u.full_name || u.username}
                        <button type="button" onClick={() => setPeople(people.filter((p) => p.id !== u.id))} aria-label={t('Olib tashlash')}><X /></button>
                      </span>
                    ))}
                  </div>
                  <button type="button" className="btn ghost sm" onClick={() => { setPeople([]); setSelGroups(new Set()) }}>{t('Hammasini tozalash')}</button>
                </div>
              )}
            </>
          )}
          {f.recurrence !== 'once' && (selGroups.size > 0 || allStaff) && (
            <span className="hint">{t("Takroriy topshiriq: guruhga keyin qo'shilgan xodimlar ham keyingi davrdan oladi.")}</span>
          )}
        </div>

        <div className="form-foot">
          {error && <Alert kind="error">{error}</Alert>}
          <div className="btn-group">
            <Link className="btn" to="/topshiriqlar">{t('Bekor qilish')}</Link>
            <button className="btn primary lg" disabled={busy}>
              {busy ? <LoaderCircle className="spin" /> : <ClipboardPlus />} {t('Topshiriq berish')}
            </button>
          </div>
        </div>
      </form>
    </>
  )
}
