import { Link } from 'react-router-dom'
import { AlarmClock, CalendarClock, ChevronRight, ClipboardList, Pause, Repeat, Users } from 'lucide-react'
import { fmtDateTime, PRIORITIES, RECURRENCES } from '../labels'
import { Empty, Skeletons } from './ui'

// Ijro progressi: qabul qilingan / tekshiruvda / ochiq
export function ProgressBar({ s }) {
  const t = s.total || 1
  const pct = (n) => `${(100 * (n || 0)) / t}%`
  return (
    <div className="ijro-bar" title={`Qabul: ${s.qabul_qilindi} · Tekshiruvda: ${s.bajarildi} · Ochiq: ${s.total - s.qabul_qilindi - s.bajarildi}`}>
      <span className="ib-done" style={{ width: pct(s.qabul_qilindi) }} />
      <span className="ib-review" style={{ width: pct(s.bajarildi) }} />
    </div>
  )
}

export default function GivenTaskList({ items }) {
  if (!items) return <Skeletons />
  if (!items.length) {
    return (
      <div className="card"><Empty icon={ClipboardList} title="Siz hali topshiriq bermagansiz">
        <Link to="/topshiriqlar/yangi" className="btn soft sm" style={{ marginTop: 12 }}><ClipboardList /> Topshiriq berish</Link>
      </Empty></div>
    )
  }
  return (
    <div className="app-list">
      {items.map((t) => {
        const s = t.stats
        const pr = PRIORITIES[t.priority]
        const done = s.total ? Math.round((100 * s.qabul_qilindi) / s.total) : 0
        return (
          <Link key={t.id} to={`/topshiriqlar/berilgan/${t.id}`} className={`card app-item p-${t.priority}`}>
            <div className={`app-icon ${pr.tone}`}><ClipboardList /></div>
            <div className="app-body">
              <div className="app-top">
                <span className="app-title">{t.title}</span>
                {t.priority !== 'oddiy' && <span className={`pill ${t.priority === 'shoshilinch' ? 'red' : 'amber'}`}>{pr.label}</span>}
                {t.recurrence !== 'once' && <span className="pill gray"><Repeat size={12} /> {RECURRENCES[t.recurrence]}</span>}
                {!t.is_active && <span className="pill gray"><Pause size={12} /> To'xtatilgan</span>}
                {s.bajarildi > 0 && <span className="needs">{s.bajarildi} ta tekshirish kerak</span>}
              </div>
              <div className="app-meta">
                <span><Users />{t.audience_text} · {s.total} ta xodim</span>
                {t.deadline && <span><CalendarClock />{fmtDateTime(t.deadline)}</span>}
                {s.overdue > 0 && <span className="text-danger"><AlarmClock /><b>{s.overdue} ta muddati o'tgan</b></span>}
              </div>
              <div className="ijro-row">
                <ProgressBar s={s} />
                <span className="ijro-pct"><b>{done}%</b> qabul qilingan</span>
              </div>
            </div>
            <ChevronRight className="app-chevron" />
          </Link>
        )
      })}
    </div>
  )
}
