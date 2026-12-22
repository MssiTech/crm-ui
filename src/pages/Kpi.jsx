import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  AlarmClockOff, ChevronLeft, ChevronRight, CircleCheck, Clock, FileSpreadsheet, Gauge, Info, LoaderCircle,
  Trophy, Users,
} from 'lucide-react'
import { download, get, qs } from '../api'
import { useAuth } from '../auth'
import Modal from '../components/Modal'
import { Alert, Empty, Skeletons } from '../components/ui'
import { fmtDateTime } from '../labels'

const iso = (d) => {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
// KPI rangi: matn ham bahoni aytadi (faqat rangga tayanmaymiz)
// Mezonlar: 85–100% a'lo, 70–85% yaxshi, 50–70% qoniqarli, 50% dan past — qoniqarsiz
const tone = (k) => (k == null ? 'gray' : k >= 85 ? 'green' : k >= 70 ? 'teal' : k >= 50 ? 'amber' : 'red')
// [nomi, oraliq, rang, quyi chegara]
const GRADES = [
  ["A'lo", '85–100%', 'green', 85], ['Yaxshi', '70–85%', 'teal', 70], ['Qoniqarli', '50–70%', 'amber', 50],
  ['Qoniqarsiz', '50% dan past', 'red', 0],
]
const GRADE_TONE = Object.fromEntries(GRADES.map(([g, , tone]) => [g, tone]))
const gradeOf = (k) => (k == null ? '' : GRADES.find((g) => k >= g[3])[0])
// Mezonlar bo'yicha xodimlar soni. Backend eski versiyada bo'lsa (summary.grades yo'q) — KPI foizidan hisoblanadi
const gradeCounts = (data) => data.summary?.grades
  || GRADES.map(([grade, range]) => ({ grade, range, count: data.rows.filter((r) => gradeOf(r.kpi) === grade).length }))
const STATUS_TONE = { vaqtida: 'green', kech: 'amber', bajarilmagan: 'red', tekshiruvda: 'blue', jarayonda: 'gray' }

export const canSeeKpi = (u) => ['bosh_vrach', 'rahbar', 'admin'].includes(u?.role)

function KpiBar({ value }) {
  if (value == null) return <span className="muted small">Baholanmagan</span>
  return (
    <span className="kpi-bar">
      <span className="kpi-track"><span className={`kpi-fill ${tone(value)}`} style={{ width: `${value}%` }} /></span>
      <b>{value}%</b>
    </span>
  )
}

function Detail({ row, params, onClose }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    get(`/task-assignments/kpi/user/${row.user.id}/${qs(params)}`).then(setItems).catch((e) => setError(e.message))
  }, [row, params])
  return (
    <Modal title={row.user.full_name} icon={Gauge} onClose={onClose} width={760}>
      <div className="stack">
        <div className="muted small">{[row.user.department, row.user.position].filter(Boolean).join(' · ')}</div>
        <div className="import-sum">
          <span className={`pill ${tone(row.kpi)}`}>KPI: {row.kpi ?? '—'}{row.kpi != null && '%'} {row.grade && `· ${row.grade}`}</span>
          <span className="pill green">O'z vaqtida: {row.vaqtida}</span>
          <span className="pill amber">Kechikib: {row.kech}</span>
          <span className="pill red">Bajarilmagan: {row.bajarilmagan}</span>
          {row.returns > 0 && <span className="pill gray">Qaytarilgan: {row.returns}</span>}
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        {!items && !error && <Skeletons n={2} />}
        {items && (
          <div className="table-wrap import-table">
            <table>
              <thead><tr><th>Topshiriq</th><th>Muddat</th><th>Topshirgan</th><th>Holat</th><th>Ball</th></tr></thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link to={`/topshiriqlar/berilgan/${t.task_id}`}>{t.title}</Link>
                      {t.is_co && <div className="muted small">Hamkor ijrochi</div>}
                    </td>
                    <td className="nowrap">{t.due_at ? fmtDateTime(t.due_at) : '—'}</td>
                    <td className="nowrap">{t.reported_at ? fmtDateTime(t.reported_at) : '—'}</td>
                    <td>
                      <span className={`pill ${STATUS_TONE[t.status]}`}>{t.status_label}</span>
                      {t.returns > 0 && <div className="muted small">{t.returns} marta qaytarilgan</div>}
                      {t.ai_score != null && <div className="muted small">AI: {t.ai_score}% mos</div>}
                    </td>
                    <td><b>{t.score ?? '—'}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default function Kpi() {
  const { user } = useAuth()
  const today = iso(new Date())
  const monthStart = today.slice(0, 8) + '01'
  const [params, setParams] = useState({ period: 'week', date: today, department: '', from: monthStart, to: today })
  const [data, setData] = useState(null)
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(null)
  const allowed = canSeeKpi(user)
  const query = useMemo(() => (params.period === 'range'
    ? { period: 'range', from: params.from, to: params.to, department: params.department }
    : { period: params.period, date: params.date, department: params.department }), [params])

  useEffect(() => { if (allowed) get('/departments/?page_size=500').then((d) => setDepartments(d.results)) }, [allowed])
  useEffect(() => {
    if (!allowed) return
    setData(null); setError('')
    get(`/task-assignments/kpi/${qs(query)}`).then(setData).catch((e) => setError(e.message))
  }, [query, allowed])

  if (!allowed) return <Navigate to="/" replace />

  const set = (patch) => setParams({ ...params, ...patch })
  const isRange = params.period === 'range'
  // Oraliqda ‹ › — xuddi shuncha kunga oldinga/orqaga suriladi
  const shift = (dir) => {
    if (!isRange) return set({ date: dir < 0 ? data.prev : data.next })
    const move = (s) => { const d = new Date(s); d.setDate(d.getDate() + dir * data.days); return iso(d) }
    set({ from: move(params.from), to: move(params.to) })
  }
  const xlsx = async () => {
    setBusy(true)
    try { await download(`/task-assignments/kpi/excel/${qs(query)}`, `KPI_${data.start}.xlsx`) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const s = data?.summary
  const cards = s && [
    ["O'rtacha KPI", s.avg_kpi == null ? '—' : `${s.avg_kpi}%`, Gauge, 'tone-teal'],
    ['Xodimlar', s.staff, Users, 'tone-blue'],
    ["O'z vaqtida bajarilgan", s.vaqtida, CircleCheck, 'tone-green'],
    ['Kechikib bajarilgan', s.kech, Clock, 'tone-amber'],
    ['Bajarilmagan', s.bajarilmagan, AlarmClockOff, 'tone-red'],
  ]

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Xodimlar KPI</h1>
          <div className="sub">Topshiriqlar ijrosi bo'yicha{user.role === 'rahbar' ? ' · siz bergan topshiriqlar' : ''}</div>
        </div>
        <button className="btn success" onClick={xlsx} disabled={!data || busy}>
          {busy ? <LoaderCircle className="spin" /> : <FileSpreadsheet />} Excel yuklab olish
        </button>
      </div>

      <div className="card report-filters kpi-filters">
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button className={params.period === 'week' ? 'active' : ''} onClick={() => set({ period: 'week' })}>Haftalik</button>
          <button className={params.period === 'month' ? 'active' : ''} onClick={() => set({ period: 'month' })}>Oylik</button>
          <button className={isRange ? 'active' : ''} onClick={() => set({ period: 'range' })}>Sana oralig'i</button>
        </div>
        {isRange ? (
          <div className="kpi-range">
            <label className="field"><span>Dan</span>
              <input type="date" value={params.from} max={params.to} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label>
            <label className="field"><span>Gacha</span>
              <input type="date" value={params.to} min={params.from} onChange={(e) => e.target.value && set({ to: e.target.value })} /></label>
          </div>
        ) : (
          <label className="field kpi-day"><span>Sana</span>
            <input type="date" value={params.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>
        )}
        <div className="kpi-nav">
          <button className="btn icon" onClick={() => shift(-1)} disabled={!data} aria-label="Oldingi davr"><ChevronLeft /></button>
          <b>{data?.label || '…'}</b>
          <button className="btn icon" onClick={() => shift(1)} disabled={!data} aria-label="Keyingi davr"><ChevronRight /></button>
          {!isRange && <button className="btn sm" onClick={() => set({ date: today })}>Joriy</button>}
        </div>
        <select value={params.department} onChange={(e) => set({ department: e.target.value })}>
          <option value="">Barcha bo'limlar</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {!data && !error && <Skeletons n={3} />}

      {data && (
        <>
          <div className="stats auto report-stats">
            {cards.map(([label, n, Icon, t]) => (
              <div key={label} className="card stat">
                <div className={`stat-icon ${t}`}><Icon /></div>
                <div><div className="num">{n}</div><div className="lbl">{label}</div></div>
              </div>
            ))}
          </div>

          <div className="card kpi-grades">
            <span className="muted small">Baholash mezonlari:</span>
            {gradeCounts(data).map((g) => (
              <span key={g.grade} className={`pill ${GRADE_TONE[g.grade]}`}>
                {g.grade} · {g.range} — <b>{g.count}</b> ta
              </span>
            ))}
          </div>

          <div className="card flush report-block">
            <div className="card-head pad"><h2><Trophy size={19} /> Reyting</h2><span className="pill teal">{data.rows.length} ta xodim</span></div>
            {data.rows.length === 0 ? (
              <Empty icon={Gauge} title="Bu davrda topshiriq yo'q">Boshqa sana yoki davrni tanlang</Empty>
            ) : (
              <div className="table-wrap">
                <table className="responsive kpi-table">
                  <thead><tr><th>#</th><th>Xodim</th><th>Topshiriq</th><th>O'z vaqtida</th><th>Kechikib</th><th>Bajarilmagan</th><th>Qaytarilgan</th><th>AI moslik</th><th>KPI</th></tr></thead>
                  <tbody>
                    {data.rows.map((r, i) => (
                      <tr key={r.user.id} className="clickable" onClick={() => setOpen(r)}>
                        <td data-label="#" className="muted">{r.kpi == null ? '—' : i + 1}</td>
                        <td className="primary-cell">
                          <b>{r.user.full_name}</b>
                          <div className="muted small">{[r.user.department, r.user.position].filter(Boolean).join(' · ')}</div>
                        </td>
                        <td data-label="Topshiriq">{r.total}{(r.tekshiruvda + r.jarayonda) > 0 && <div className="muted small nowrap">{r.tekshiruvda + r.jarayonda} jarayonda</div>}</td>
                        <td data-label="O'z vaqtida"><b className="text-success">{r.vaqtida}</b></td>
                        <td data-label="Kechikib">{r.kech}</td>
                        <td data-label="Bajarilmagan">{r.bajarilmagan > 0 ? <b className="text-danger">{r.bajarilmagan}</b> : 0}</td>
                        <td data-label="Qaytarilgan">{r.returns}</td>
                        <td data-label="AI moslik">{r.ai_avg == null ? '—' : `${r.ai_avg}%`}</td>
                        <td data-label="KPI">
                          <KpiBar value={r.kpi} />
                          {r.grade && <div className="muted small">{r.grade}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-danger small kpi-note">
            <Info size={14} /> Ball: o'z vaqtida bajarilgan — 100, kechikib — 60, har bir qaytarish −10, muddati o'tib
            bajarilmagan — 0. Tekshiruvdagi va muddati hali kelmagan topshiriqlar hisoblanmaydi.
            Baho: 85–100% — a'lo, 70–85% — yaxshi, 50–70% — qoniqarli, 50% dan past — qoniqarsiz.
          </p>
        </>
      )}
      {open && <Detail row={open} params={query} onClose={() => setOpen(null)} />}
    </>
  )
}
