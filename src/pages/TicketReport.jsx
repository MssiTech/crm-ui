import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  BarChart3, CalendarRange, ChevronLeft, CircleCheck, Clock, FileSpreadsheet, Hourglass, Inbox, Layers,
  LoaderCircle, Printer, Sparkles, Users,
} from 'lucide-react'
import { download, get, qs } from '../api'
import { useAuth } from '../auth'
import { Alert, Empty, Skeletons } from '../components/ui'
import { fmtDateTime, isAkt, ORG_NAME, TICKET_STATUSES } from '../labels'

const iso = (d) => {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const ruDate = (s) => s.split('-').reverse().join('.')

function presets() {
  const t = new Date()
  const today = iso(t)
  const monday = new Date(t)
  monday.setDate(t.getDate() - ((t.getDay() + 6) % 7))
  const firstThis = new Date(t.getFullYear(), t.getMonth(), 1)
  const firstPrev = new Date(t.getFullYear(), t.getMonth() - 1, 1)
  const lastPrev = new Date(t.getFullYear(), t.getMonth(), 0)
  return [
    ['Bugun', today, today],
    ['Shu hafta', iso(monday), today],
    ['Shu oy', iso(firstThis), today],
    ["O'tgan oy", iso(firstPrev), iso(lastPrev)],
  ]
}

export default function TicketReport() {
  const { user } = useAuth()
  const allowed = isAkt(user) || user.role === 'bosh_vrach'
  const P = useMemo(presets, [])
  const [f, setF] = useState({ from: P[2][1], to: P[2][2], assignee: '', status: '', category: '' })
  const [data, setData] = useState(null)
  const [cats, setCats] = useState([])
  const [staffOpts, setStaffOpts] = useState({})
  const [error, setError] = useState('')
  const [xlsBusy, setXlsBusy] = useState(false)

  useEffect(() => { if (allowed) get('/tickets/categories/').then(setCats) }, [allowed])

  useEffect(() => {
    if (!allowed) return
    setData(null)
    setError('')
    get(`/tickets/report/${qs(f)}`)
      .then((d) => {
        setData(d)
        // AKT xodimlari ro'yxati (filtr uchun) — ko'rilgan hisobotlardan yig'iladi
        setStaffOpts((o) => ({ ...o, ...Object.fromEntries(d.by_staff.map((s) => [s.id, s.name])) }))
      })
      .catch((e) => setError(e.message))
  }, [f, allowed])

  if (!allowed) return <Navigate to="/murojaatlar" replace />

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const xlsx = async () => {
    setXlsBusy(true)
    try { await download(`/tickets/report-xlsx/${qs(f)}`, `AKT_hisobot_${f.from}_${f.to}.xlsx`) }
    catch (e) { setError(e.message) }
    finally { setXlsBusy(false) }
  }
  const s = data?.summary
  const cards = s && [
    ['Jami murojaat', s.total, Layers, 'tone-teal'],
    ['Hal qilingan', s.done, CircleCheck, 'tone-green'],
    ['Jarayonda', s.in_work, Hourglass, 'tone-amber'],
    ['Yangi (olinmagan)', s.new, Sparkles, 'tone-blue'],
    ["O'rtacha hal qilish vaqti", s.avg_resolve_text || '—', Clock, 'tone-violet'],
  ]

  return (
    <>
      <Link to="/murojaatlar" className="back-link no-print"><ChevronLeft /> Murojaatlar</Link>
      <div className="page-head">
        <div>
          <h1>AKT ishlari hisoboti</h1>
          <div className="sub">{ruDate(f.from)} — {ruDate(f.to)}</div>
          <div className="print-only print-org">{ORG_NAME}</div>
        </div>
        <div className="btn-group no-print">
          <button className="btn" onClick={() => window.print()} disabled={!data}><Printer /> Chop etish</button>
          <button className="btn success" onClick={xlsx} disabled={!data || xlsBusy}>
            {xlsBusy ? <LoaderCircle className="spin" /> : <FileSpreadsheet />} Excel yuklab olish
          </button>
        </div>
      </div>

      <div className="card report-filters no-print">
        <div className="presets">
          {P.map(([label, a, b]) => (
            <button key={label} className={`btn sm ${f.from === a && f.to === b ? 'soft' : ''}`} onClick={() => setF({ ...f, from: a, to: b })}>{label}</button>
          ))}
        </div>
        <div className="rf-grid">
          <label className="field"><span><CalendarRange size={14} style={{ verticalAlign: -2 }} /> Dan</span>
            <input type="date" value={f.from} max={f.to} onChange={set('from')} /></label>
          <label className="field"><span>Gacha</span>
            <input type="date" value={f.to} min={f.from} onChange={set('to')} /></label>
          <label className="field"><span>AKT xodimi</span>
            <select value={f.assignee} onChange={set('assignee')}>
              <option value="">Hammasi</option>
              <option value={user.id}>Faqat men</option>
              {Object.entries(staffOpts).filter(([id]) => Number(id) !== user.id).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
              <option value="none">Hali olinmagan</option>
            </select></label>
          <label className="field"><span>Holati</span>
            <select value={f.status} onChange={set('status')}>
              <option value="">Hammasi</option>
              {Object.entries(TICKET_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select></label>
          <label className="field"><span>Muammo turi</span>
            <select value={f.category} onChange={set('category')}>
              <option value="">Hammasi</option>
              {cats.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select></label>
        </div>
      </div>

      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {!data && !error && <Skeletons n={3} />}

      {data && (
        <>
          <div className="stats auto report-stats">
            {cards.map(([label, n, Icon, tone]) => (
              <div key={label} className="card stat">
                <div className={`stat-icon ${tone}`}><Icon /></div>
                <div><div className={`num ${typeof n === 'string' ? 'num-text' : ''}`}>{n}</div><div className="lbl">{label}</div></div>
              </div>
            ))}
          </div>

          {data.by_staff.length > 0 && (
            <div className="card flush report-block">
              <div className="card-head pad"><h2><Users size={19} /> AKT xodimlari bo'yicha</h2></div>
              <div className="table-wrap">
                <table className="responsive">
                  <thead><tr><th>AKT xodimi</th><th>Olgan</th><th>Jarayonda</th><th>Hal qilgan</th><th>Shundan yopilgan</th><th>O'rtacha vaqt</th></tr></thead>
                  <tbody>
                    {data.by_staff.map((r) => (
                      <tr key={r.id}>
                        <td className="primary-cell"><b>{r.name}</b></td>
                        <td data-label="Olgan">{r.taken}</td>
                        <td data-label="Jarayonda">{r.in_work}</td>
                        <td data-label="Hal qilgan"><b className="text-success">{r.done}</b></td>
                        <td data-label="Yopilgan">{r.closed}</td>
                        <td data-label="O'rtacha vaqt">{r.avg_resolve_text || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.by_category.length > 0 && (
            <div className="card report-block">
              <h2><BarChart3 size={19} /> Muammo turlari</h2>
              <div className="cat-bars">
                {data.by_category.map((c) => (
                  <div key={c.category} className="cat-bar">
                    <span className="cb-label">{c.label}</span>
                    <span className="cb-track"><span className="cb-fill" style={{ width: `${(c.count / s.total) * 100}%` }} /></span>
                    <span className="cb-num"><b>{c.count}</b> <span className="muted small">({c.done} hal)</span></span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card flush report-block">
            <div className="card-head pad"><h2><Inbox size={19} /> Murojaatlar ro'yxati</h2><span className="pill teal">{data.rows.length} ta</span></div>
            {data.rows.length === 0 ? (
              <Empty icon={Inbox} title="Bu oraliqda murojaat yo'q">Boshqa sana yoki filtrni tanlang</Empty>
            ) : (
              <div className="table-wrap">
                <table className="responsive report-table">
                  <thead><tr><th>№</th><th>Sana</th><th>Kimdan</th><th>Muammo</th><th>Holati</th><th>AKT xodimi</th><th>Nima qilindi</th></tr></thead>
                  <tbody>
                    {data.rows.map((r) => (
                      <tr key={r.id}>
                        <td data-label="№"><Link to={`/murojaatlar/${r.id}`}>#{r.id}</Link></td>
                        <td data-label="Sana" className="nowrap">{fmtDateTime(r.created_at)}</td>
                        <td className="primary-cell">
                          <b>{r.author}</b>
                          <div className="muted small">{[r.department, r.location].filter(Boolean).join(' · ')}</div>
                        </td>
                        <td data-label="Muammo" className="wide-cell"><span className="cat-name">{r.category}</span> {r.description}</td>
                        <td data-label="Holati"><span className={`pill ${TICKET_STATUSES[r.status]?.cls}`}>{TICKET_STATUSES[r.status]?.label}</span></td>
                        <td data-label="AKT xodimi">{r.assignee || <span className="muted">—</span>}</td>
                        <td data-label="Nima qilindi" className="wide-cell">
                          {r.resolution || <span className="muted">—</span>}
                          {r.resolved_at && <div className="muted small">{fmtDateTime(r.resolved_at)} · {r.resolve_text}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
