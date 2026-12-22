import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  BarChart3, CalendarRange, ChevronLeft, CircleCheck, Clock, FileSpreadsheet, Hourglass, Inbox, Layers,
  LoaderCircle, Printer, Sparkles, Users,
} from 'lucide-react'
import { download, get, qs } from '../api'
import { useAuth } from '../auth'
import { Alert, Empty, Skeletons } from '../components/ui'
import { fmtDateTime, isAkt, orgName, TICKET_STATUSES } from '../labels'
import { t } from '../i18n'

const iso = (d) => {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const ruDate = (s) => s.split('-').reverse().join('.')

function presets() {
  const now = new Date()
  const today = iso(now)
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  const firstThis = new Date(now.getFullYear(), now.getMonth(), 1)
  const firstPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastPrev = new Date(now.getFullYear(), now.getMonth(), 0)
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
    [t('Jami murojaat'), s.total, Layers, 'tone-teal'],
    [t('Hal qilingan'), s.done, CircleCheck, 'tone-green'],
    [t('Jarayonda'), s.in_work, Hourglass, 'tone-amber'],
    [t('Yangi (olinmagan)'), s.new, Sparkles, 'tone-blue'],
    [t("O'rtacha hal qilish vaqti"), s.avg_resolve_text || '—', Clock, 'tone-violet'],
  ]

  return (
    <>
      <Link to="/murojaatlar" className="back-link no-print"><ChevronLeft /> {t('Murojaatlar')}</Link>
      <div className="page-head">
        <div>
          <h1>{t('AKT ishlari hisoboti')}</h1>
          <div className="sub">{ruDate(f.from)} — {ruDate(f.to)}</div>
          <div className="print-only print-org">{orgName()}</div>
        </div>
        <div className="btn-group no-print">
          <button className="btn" onClick={() => window.print()} disabled={!data}><Printer /> {t('Chop etish')}</button>
          <button className="btn success" onClick={xlsx} disabled={!data || xlsBusy}>
            {xlsBusy ? <LoaderCircle className="spin" /> : <FileSpreadsheet />} {t('Excel yuklab olish')}
          </button>
        </div>
      </div>

      <div className="card report-filters no-print">
        <div className="presets">
          {P.map(([label, a, b]) => (
            <button key={label} className={`btn sm ${f.from === a && f.to === b ? 'soft' : ''}`} onClick={() => setF({ ...f, from: a, to: b })}>{t(label)}</button>
          ))}
        </div>
        <div className="rf-grid">
          <label className="field"><span><CalendarRange size={14} style={{ verticalAlign: -2 }} /> {t('Dan')}</span>
            <input type="date" value={f.from} max={f.to} onChange={set('from')} /></label>
          <label className="field"><span>{t('Gacha')}</span>
            <input type="date" value={f.to} min={f.from} onChange={set('to')} /></label>
          <label className="field"><span>{t('AKT xodimi')}</span>
            <select value={f.assignee} onChange={set('assignee')}>
              <option value="">{t('Hammasi')}</option>
              <option value={user.id}>{t('Faqat men')}</option>
              {Object.entries(staffOpts).filter(([id]) => Number(id) !== user.id).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
              <option value="none">{t('Hali olinmagan')}</option>
            </select></label>
          <label className="field"><span>{t('Holati')}</span>
            <select value={f.status} onChange={set('status')}>
              <option value="">{t('Hammasi')}</option>
              {Object.entries(TICKET_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select></label>
          <label className="field"><span>{t('Muammo turi')}</span>
            <select value={f.category} onChange={set('category')}>
              <option value="">{t('Hammasi')}</option>
              {cats.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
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
              <div className="card-head pad"><h2><Users size={19} /> {t("AKT xodimlari bo'yicha")}</h2></div>
              <div className="table-wrap">
                <table className="responsive">
                  <thead><tr><th>{t('AKT xodimi')}</th><th>{t('Olgan')}</th><th>{t('Jarayonda')}</th><th>{t('Hal qilgan')}</th><th>{t('Shundan yopilgan')}</th><th>{t("O'rtacha vaqt")}</th></tr></thead>
                  <tbody>
                    {data.by_staff.map((r) => (
                      <tr key={r.id}>
                        <td className="primary-cell"><b>{r.name}</b></td>
                        <td data-label={t('Olgan')}>{r.taken}</td>
                        <td data-label={t('Jarayonda')}>{r.in_work}</td>
                        <td data-label={t('Hal qilgan')}><b className="text-success">{r.done}</b></td>
                        <td data-label={t('Yopilgan')}>{r.closed}</td>
                        <td data-label={t("O'rtacha vaqt")}>{r.avg_resolve_text || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.by_category.length > 0 && (
            <div className="card report-block">
              <h2><BarChart3 size={19} /> {t('Muammo turlari')}</h2>
              <div className="cat-bars">
                {data.by_category.map((c) => (
                  <div key={c.category} className="cat-bar">
                    <span className="cb-label">{t(c.label)}</span>
                    <span className="cb-track"><span className="cb-fill" style={{ width: `${(c.count / s.total) * 100}%` }} /></span>
                    <span className="cb-num"><b>{c.count}</b> <span className="muted small">({t('{n} hal', { n: c.done })})</span></span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card flush report-block">
            <div className="card-head pad"><h2><Inbox size={19} /> {t("Murojaatlar ro'yxati")}</h2><span className="pill teal">{t('{n} ta', { n: data.rows.length })}</span></div>
            {data.rows.length === 0 ? (
              <Empty icon={Inbox} title={t("Bu oraliqda murojaat yo'q")}>{t('Boshqa sana yoki filtrni tanlang')}</Empty>
            ) : (
              <div className="table-wrap">
                <table className="responsive report-table">
                  <thead><tr><th>№</th><th>{t('Sana')}</th><th>{t('Kimdan')}</th><th>{t('Muammo')}</th><th>{t('Holati')}</th><th>{t('AKT xodimi')}</th><th>{t('Nima qilindi')}</th></tr></thead>
                  <tbody>
                    {data.rows.map((r) => (
                      <tr key={r.id}>
                        <td data-label="№"><Link to={`/murojaatlar/${r.id}`}>#{r.id}</Link></td>
                        <td data-label={t('Sana')} className="nowrap">{fmtDateTime(r.created_at)}</td>
                        <td className="primary-cell">
                          <b>{r.author}</b>
                          <div className="muted small">{[r.department, r.location].filter(Boolean).join(' · ')}</div>
                        </td>
                        <td data-label={t('Muammo')} className="wide-cell"><span className="cat-name">{t(r.category)}</span> {r.description}</td>
                        <td data-label={t('Holati')}><span className={`pill ${TICKET_STATUSES[r.status]?.cls}`}>{TICKET_STATUSES[r.status]?.label}</span></td>
                        <td data-label={t('AKT xodimi')}>{r.assignee || <span className="muted">—</span>}</td>
                        <td data-label={t('Nima qilindi')} className="wide-cell">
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
