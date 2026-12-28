import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlarmClockOff, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Clock, FileSpreadsheet, Gauge, Info, LoaderCircle,
  Trophy, Users,
} from 'lucide-react'
import { download, get, qs } from '../api'
import { useAuth } from '../auth'
import Modal from '../components/Modal'
import { Alert, Empty, Skeletons } from '../components/ui'
import { fmtDateTime } from '../labels'
import { t } from '../i18n'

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
const STATUS_TONE = { vaqtida: 'green', kech: 'amber', bajarilmagan: 'red', qaytarildi: 'amber', tekshiruvda: 'blue', jarayonda: 'gray' }

export const canSeeKpi = (u) => ['bosh_vrach', 'rahbar', 'admin'].includes(u?.role)

function KpiBar({ value }) {
  if (value == null) return <span className="muted small">{t('Baholanmagan')}</span>
  return (
    <span className="kpi-bar">
      <span className="kpi-track"><span className={`kpi-fill ${tone(value)}`} style={{ width: `${value}%` }} /></span>
      <b>{value}%</b>
    </span>
  )
}

// Har bir topshiriq va uning bali (xodim o'zinikini, rahbar — tanlangan xodimnikini ko'radi)
function TaskScores({ userId, params, leader }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setItems(null); setError('')
    get(`/task-assignments/kpi/user/${userId}/${qs(params)}`).then(setItems).catch((e) => setError(e.message))
  }, [userId, params])
  if (error) return <Alert kind="error">{error}</Alert>
  if (!items) return <Skeletons n={2} />
  if (items.length === 0) return <Empty icon={Gauge} title={t("Bu davrda topshiriq yo'q")}>{t('Boshqa sana yoki davrni tanlang')}</Empty>
  return (
    <div className="table-wrap import-table">
      <table>
        <thead><tr><th>{t('Topshiriq')}</th><th>{t('Muddat')}</th><th>{t('Topshirgan')}</th><th>{t('Holat')}</th><th>{t('Ball')}</th></tr></thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td>
                <Link to={leader ? `/topshiriqlar/berilgan/${it.task_id}` : `/topshiriqlar/${it.id}`}>{it.title}</Link>
                {it.given_by && <div className="muted small">{t('Kim bergan')}: {it.given_by}</div>}
                {it.is_co && <div className="muted small">{t('Hamkor ijrochi')}</div>}
              </td>
              <td className="nowrap">{it.due_at ? fmtDateTime(it.due_at) : '—'}</td>
              <td className="nowrap">{it.reported_at ? fmtDateTime(it.reported_at) : '—'}</td>
              <td>
                <span className={`pill ${STATUS_TONE[it.status]}`}>{t(it.status_label)}</span>
                {it.returns > 0 && <div className="muted small">{t('{n} marta qaytarilgan', { n: it.returns })}</div>}
                {it.ai_score != null && <div className="muted small">{t('AI: {n}% mos', { n: it.ai_score })}</div>}
              </td>
              <td><b className={it.score == null ? 'muted' : `text-${it.score >= 85 ? 'success' : it.score >= 50 ? 'warning' : 'danger'}`}>{it.score ?? '—'}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Summary({ row, own }) {
  return (
    <div className="import-sum">
      <span className={`pill ${tone(row.kpi)}`}>KPI: {row.kpi ?? '—'}{row.kpi != null && '%'} {row.grade && `· ${t(row.grade)}`}</span>
      {row.bonus != null && <span className={`pill ${tone(row.kpi)}`}>{own ? t('Oylik ball') : t('Oylik ustama')}: <b>{row.bonus}%</b></span>}
      {row.quiz && <span className={`pill ${row.quiz.add ? 'green' : 'gray'}`}>{t("Test qo'shimchasi")}: <b>+{row.quiz.add}%</b>{row.quiz.percent != null && ` (${t("o'tilgan testlar {n}%", { n: row.quiz.percent })})`}</span>}
      <span className="pill green">{t("O'z vaqtida:")} {row.vaqtida}</span>
      <span className="pill amber">{t('Kechikib:')} {row.kech}</span>
      <span className="pill red">{t('Bajarilmagan:')} {row.bajarilmagan}</span>
      {row.returns > 0 && <span className="pill gray">{t('Qaytarilgan:')} {row.returns}</span>}
      {row.months && (
        <div className="kpi-months">
          <span className="muted small">{t("Kvartal KPI — 3 oylik KPI o'rtachasi:")}</span>
          {row.months.map((m) => (
            <span key={m.label} className={`pill ${m.kpi == null ? 'gray' : tone(m.kpi)}`}>{m.label}: <b>{m.kpi == null ? '—' : `${m.kpi}%`}</b></span>
          ))}
        </div>
      )}
    </div>
  )
}

function Detail({ row, params, onClose }) {
  return (
    <Modal title={row.user.full_name} icon={Gauge} onClose={onClose} width={760}>
      <div className="stack">
        <div className="muted small">{[row.user.department, row.user.position].filter(Boolean).join(' · ')}</div>
        <Summary row={row} />
        <TaskScores userId={row.user.id} params={params} leader />
      </div>
    </Modal>
  )
}

// Xodimlar guruhi (backend: tasks/kpi.py RATING_GROUPS)
const KPI_GROUPS = [['mamuriy', "Ma'muriy xodimlar"], ['bolim_boshligi', "Bo'lim boshliqlari"], ['katta_hamshira', 'Katta hamshiralar']]

export default function Kpi() {
  const { user } = useAuth()
  const today = iso(new Date())
  const monthStart = today.slice(0, 8) + '01'
  const [params, setParams] = useState({ period: canSeeKpi(user) ? 'week' : 'month', date: today, group: '', from: monthStart, to: today })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(null)
  const leader = canSeeKpi(user)  // rahbar — hammani, qolganlar — faqat o'zini
  const query = useMemo(() => (params.period === 'range'
    ? { period: 'range', from: params.from, to: params.to, group: params.group }
    : { period: params.period, date: params.date, group: params.group }), [params])

  useEffect(() => {
    setData(null); setError('')
    get(`/task-assignments/kpi/${qs(query)}`).then(setData).catch((e) => setError(e.message))
  }, [query])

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
    try { await download(`/task-assignments/kpi/excel/${qs(query)}`, `${leader ? 'KPI' : 'Mening_KPI'}_${data.start}.xlsx`) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const s = data?.summary
  const cards = s && [
    [t("O'rtacha KPI"), s.avg_kpi == null ? '—' : `${s.avg_kpi}%`, Gauge, 'tone-teal'],
    leader && [t('Xodimlar'), s.staff, Users, 'tone-blue'],
    [t("O'z vaqtida bajarilgan"), s.vaqtida, CircleCheck, 'tone-green'],
    [t('Kechikib bajarilgan'), s.kech, Clock, 'tone-amber'],
    [t('Bajarilmagan'), s.bajarilmagan, AlarmClockOff, 'tone-red'],
  ].filter(Boolean)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{leader ? t('Xodimlar KPI') : t('Mening KPI')}</h1>
          <div className="sub">{leader ? t("Topshiriqlar ijrosi bo'yicha") : t("Har bir topshiriq bahosi va oylik natija")}{user.role === 'rahbar' ? ` · ${t('siz bergan topshiriqlar')}` : ''}</div>
        </div>
        <button className="btn success" onClick={xlsx} disabled={!data || busy}>
          {busy ? <LoaderCircle className="spin" /> : <FileSpreadsheet />} {t('Excel yuklab olish')}
        </button>
      </div>

      <div className="card kpi-filters">
        <div className="tabs kpi-tabs">
          <button className={params.period === 'week' ? 'active' : ''} onClick={() => set({ period: 'week' })}>{t('Haftalik')}</button>
          <button className={params.period === 'month' ? 'active' : ''} onClick={() => set({ period: 'month' })}>{t('Oylik')}</button>
          <button className={params.period === 'quarter' ? 'active' : ''} onClick={() => set({ period: 'quarter' })}>{t('Kvartal')}</button>
          <button className={isRange ? 'active' : ''} onClick={() => set({ period: 'range' })}>{t("Sana oralig'i")}</button>
        </div>
        <div className="kpi-nav">
          <button type="button" className="kpi-nav-btn" onClick={() => shift(-1)} disabled={!data} aria-label={t('Oldingi davr')}><ChevronLeft /></button>
          <span className="kpi-nav-label"><CalendarDays size={16} /> {data?.label || '…'}</span>
          <button type="button" className="kpi-nav-btn" onClick={() => shift(1)} disabled={!data} aria-label={t('Keyingi davr')}><ChevronRight /></button>
        </div>
        {!isRange && data && (today < data.start || today > data.end) && (
          <button type="button" className="btn soft sm" onClick={() => set({ date: today })}>{t('Joriy')}</button>
        )}
        <div className="kpi-filter-end">
          {isRange ? (
            <div className="kpi-range">
              <input type="date" value={params.from} max={params.to} aria-label={t('Dan')} title={t('Dan')}
                onChange={(e) => e.target.value && set({ from: e.target.value })} />
              <span className="muted">—</span>
              <input type="date" value={params.to} min={params.from} aria-label={t('Gacha')} title={t('Gacha')}
                onChange={(e) => e.target.value && set({ to: e.target.value })} />
            </div>
          ) : (
            <input type="date" className="kpi-date" value={params.date} aria-label={t('Sana')} title={t('Sana')}
              onChange={(e) => e.target.value && set({ date: e.target.value })} />
          )}
          {leader && (
            <select value={params.group} onChange={(e) => set({ group: e.target.value })} aria-label={t('Xodimlar guruhi')}>
              <option value="">{t('Barcha xodimlar')}</option>
              {KPI_GROUPS.map(([k, label]) => <option key={k} value={k}>{t(label)}</option>)}
            </select>
          )}
        </div>
      </div>

      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {!data && !error && <Skeletons n={3} />}

      {data && (
        <>
          <div className="stats auto report-stats">
            {cards.map(([label, n, Icon, tn]) => (
              <div key={label} className="card stat">
                <div className={`stat-icon ${tn}`}><Icon /></div>
                <div><div className="num">{n}</div><div className="lbl">{label}</div></div>
              </div>
            ))}
          </div>

          {leader && <div className="card kpi-grades">
            <span className="muted small">{t('Baholash mezonlari:')}</span>
            {gradeCounts(data).map((g) => (
              <span key={g.grade} className={`pill ${GRADE_TONE[g.grade]}`}>
                {t(g.grade)} · {t(g.range)} — <b>{g.count}</b> {t('ta')}
              </span>
            ))}
          </div>}

          {!leader && (
            <div className="card report-block">
              <div className="card-head" style={{ marginBottom: 12 }}><h2><Gauge size={19} /> {t('Har bir topshiriq bahosi')}</h2></div>
              {data.rows[0] && <div style={{ marginBottom: 12 }}><Summary row={data.rows[0]} own /></div>}
              <TaskScores userId={user.id} params={query} />
            </div>
          )}

          {leader && <div className="card flush report-block">
            <div className="card-head pad"><h2><Trophy size={19} /> {t('Reyting')}</h2><span className="pill teal">{t('{n} ta xodim', { n: data.rows.length })}</span></div>
            {data.rows.length === 0 ? (
              <Empty icon={Gauge} title={t("Bu davrda topshiriq yo'q")}>{t('Boshqa sana yoki davrni tanlang')}</Empty>
            ) : (
              <div className="table-wrap">
                <table className="responsive kpi-table">
                  <thead><tr><th>#</th><th>{t('Xodim')}</th><th>{t('Topshiriq')}</th><th>{t("O'z vaqtida")}</th><th>{t('Kechikib')}</th><th>{t('Bajarilmagan')}</th><th>{t('Qaytarilgan')}</th><th>{t('AI moslik')}</th>{params.period === 'quarter' && data.rows[0]?.months?.map((m) => <th key={m.label}>{m.label}</th>)}<th>KPI</th>{params.period === 'month' && <th>{t('Ustama')}</th>}</tr></thead>
                  <tbody>
                    {data.rows.map((r, i) => (
                      <tr key={r.user.id} className="clickable" onClick={() => setOpen(r)}>
                        <td data-label="#" className="muted">{r.kpi == null ? '—' : i + 1}</td>
                        <td className="primary-cell">
                          <b>{r.user.full_name}</b>
                          <div className="muted small">{[r.user.department, r.user.position].filter(Boolean).join(' · ')}</div>
                        </td>
                        <td data-label={t('Topshiriq')}>{r.total}{(r.tekshiruvda + r.jarayonda) > 0 && <div className="muted small nowrap">{t('{n} jarayonda', { n: r.tekshiruvda + r.jarayonda })}</div>}</td>
                        <td data-label={t("O'z vaqtida")}><b className="text-success">{r.vaqtida}</b></td>
                        <td data-label={t('Kechikib')}>{r.kech}</td>
                        <td data-label={t('Bajarilmagan')}>{r.bajarilmagan > 0 ? <b className="text-danger">{r.bajarilmagan}</b> : 0}</td>
                        <td data-label={t('Qaytarilgan')}>{r.returns}</td>
                        <td data-label={t('AI moslik')}>{r.ai_avg == null ? '—' : `${r.ai_avg}%`}</td>
                        {params.period === 'quarter' && r.months?.map((m) => (
                          <td key={m.label} data-label={m.label}>{m.kpi == null ? <span className="muted">—</span> : `${m.kpi}%`}</td>
                        ))}
                        <td data-label="KPI">
                          <KpiBar value={r.kpi} />
                          {r.grade && <div className="muted small">{t(r.grade)}{r.quiz?.add > 0 && ` · ${t('test +{n}%', { n: r.quiz.add })}`}</div>}
                        </td>
                        {params.period === 'month' && <td data-label={t('Ustama')}>{r.bonus == null ? '—' : <b>{r.bonus}%</b>}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>}

          <p className="text-danger small kpi-note">
            <Info size={14} /> {t("Ball hisobot sifatidan — AI bahosi: to'liq va xatosiz — 85–100, xatolar bor — 70–84, qisman yoki xatolar ko'p — 50–69, bo'sh, boshqa ish yoki nusxa — 0–49. Kech yuborilgan — AI bali × 0,6; har bir qaytarish −10; muddati o'tib bajarilmagan — 0. Rahbarning qabul qilishi ballga ta'sir qilmaydi. Baho: 85–100% — a'lo, 70–85% — yaxshi, 50–70% — qoniqarli, 50% dan past — qoniqarsiz.")}
            {' '}{leader ? t("Oylik ustama: a'lo — 100%, yaxshi — 50%, qoniqarli — 30%.") : t("Oylik ball: a'lo — 100%, yaxshi — 50%, qoniqarli — 30%.")}
            {' '}{t("Oylik KPI ga kundalik test 10% gacha qo'shadi: KPI kamida 70% va o'tilgan testlar kamida 60% bo'lsa.")}
          </p>
        </>
      )}
      {open && <Detail row={open} params={query} onClose={() => setOpen(null)} />}
    </>
  )
}
