// Bosh sahifadagi xodimlar reytingi: har kim o'z guruhini ko'radi (katta hamshiralar / bo'lim boshliqlari /
// ma'muriy xodimlar); Bosh vrach, o'rinbosar va Admin — guruhni almashtiradi. Oy/hafta, guruh/bo'lim.
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react'
import { get, qs } from '../api'
import { useAuth } from '../auth'
import { t } from '../i18n'
import { Alert } from './ui'

const tone = (k) => (k >= 85 ? 'green' : k >= 70 ? 'teal' : k >= 50 ? 'amber' : 'red')
// Medal — faqat kamida «Qoniqarli» (50%+) ballga
const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' }
const iso = (d) => (typeof d === 'string' ? d : d.toISOString().slice(0, 10))

function Row({ r }) {
  return (
    <li className={`rating-row ${r.me ? 'me' : ''}`}>
      <span className="rating-place" aria-label={t('{n}-o\'rin', { n: r.place })}>{(r.kpi >= 50 && MEDAL[r.place]) || r.place}</span>
      <div className="rating-who">
        <div className="rating-name">{r.user.full_name}{r.me && <span className="pill blue">{t('Siz')}</span>}</div>
        <div className="muted small">{[r.user.department, r.user.position].filter(Boolean).join(' · ')}</div>
      </div>
      <div className="rating-score">
        <div className="rating-bar"><span className={tone(r.kpi)} style={{ width: `${r.kpi}%` }} /></div>
        <b>{r.kpi}%</b>
        <span className={`pill ${tone(r.kpi)}`}>{t(r.grade)}</span>
        <span className="muted small rating-done" title={t('Bajarilgan topshiriqlar')}>{r.done}/{r.total}</span>
      </div>
    </li>
  )
}

export default function Rating() {
  const { user } = useAuth()
  const [period, setPeriod] = useState('month')
  const [scope, setScope] = useState('all')
  const [group, setGroup] = useState('')
  const [day, setDay] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setError('')
    get(`/task-assignments/rating/${qs({ period, scope, date: day, group })}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
    return () => { alive = false }
  }, [period, scope, day, group])

  const today = iso(new Date())
  const isCurrent = data && today >= data.start && today <= data.end

  return (
    <section className="dash-section rating-section">
      <div className="section-title">
        <h2><Trophy size={19} /> {t('Xodimlar reytingi')}{data?.group_label && <span className="muted" style={{ fontWeight: 500 }}> · {data.group_label}</span>}</h2>
      </div>
      <div className="card rating-card">
        {data?.groups?.length > 0 && (
          <div className="tabs" style={{ marginBottom: 12 }}>
            {data.groups.map((g) => (
              <button key={g.key} className={data.group === g.key ? 'active' : ''} onClick={() => setGroup(g.key)}>{g.label}</button>
            ))}
          </div>
        )}
        <div className="rating-filters">
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button className={period === 'month' ? 'active' : ''} onClick={() => { setPeriod('month'); setDay('') }}>{t('Oylik')}</button>
            <button className={period === 'week' ? 'active' : ''} onClick={() => { setPeriod('week'); setDay('') }}>{t('Haftalik')}</button>
          </div>
          {user.department && (
            <div className="tabs" style={{ marginBottom: 0 }}>
              <button className={scope === 'all' ? 'active' : ''} onClick={() => setScope('all')}>{t('Barchasi')}</button>
              <button className={scope === 'department' ? 'active' : ''} onClick={() => setScope('department')}>{t("Bo'limim")}</button>
            </div>
          )}
          {data && (
            <div className="rating-nav">
              <button className="btn ghost sm icon" aria-label={t('Oldingi')} onClick={() => setDay(data.prev)}><ChevronLeft /></button>
              <span>{data.label}</span>
              <button className="btn ghost sm icon" aria-label={t('Keyingi')} disabled={isCurrent} onClick={() => setDay(data.next)}><ChevronRight /></button>
            </div>
          )}
        </div>

        {error && <Alert kind="error">{error}</Alert>}
        {!data && !error && <div className="skeleton" style={{ height: 160 }} />}
        {data && (data.count === 0 ? (
          <p className="muted rating-empty">{t("Bu davrda hali baholangan topshiriq yo'q.")}</p>
        ) : (
          <>
            <ol className="rating-list">
              {data.top.map((r) => <Row key={r.user.id} r={r} />)}
            </ol>
            {data.me && (
              <ol className="rating-list rating-mine">
                <li className="rating-gap">…</li>
                <Row r={data.me} />
              </ol>
            )}
            <div className="muted small rating-foot">
              {data.me_place
                ? t("Sizning o'rningiz: {place} / {count}", { place: data.me_place, count: data.count })
                : t('Bu davrda sizning baholangan topshiriqlaringiz hali yo\'q.')}
              {' · '}{t("Ball: o'z vaqtida — 100, kechikib — 60, har bir qaytarish −10, muddati o'tib bajarilmagan — 0.")}
            </div>
          </>
        ))}
      </div>
    </section>
  )
}
