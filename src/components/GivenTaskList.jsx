import { Link } from 'react-router-dom'
import { AlarmClock, CalendarCheck, CalendarClock, ChevronRight, ClipboardList, Pause, Repeat, User, Users } from 'lucide-react'
import { useAuth } from '../auth'
import { fmtDate, fmtDateTime, PRIORITIES, RECURRENCES } from '../labels'
import { Empty, Skeletons } from './ui'
import { t } from '../i18n'

// Ijro progressi: qabul qilingan / tekshiruvda / ochiq
export function ProgressBar({ s }) {
  const tot = s.total || 1
  const pct = (n) => `${(100 * (n || 0)) / tot}%`
  return (
    <div className="ijro-bar" title={t('Qabul: {a} · Tekshiruvda: {b} · Ochiq: {c}', { a: s.qabul_qilindi, b: s.bajarildi, c: s.total - s.qabul_qilindi - s.bajarildi })}>
      <span className="ib-done" style={{ width: pct(s.qabul_qilindi) }} />
      <span className="ib-review" style={{ width: pct(s.bajarildi) }} />
    </div>
  )
}

export default function GivenTaskList({ items, filtered }) {
  const { user } = useAuth()
  if (!items) return <Skeletons />
  if (!items.length && filtered) {
    return <div className="card"><Empty icon={ClipboardList} title={t("Bu bo'limda topshiriq yo'q")} /></div>
  }
  if (!items.length) {
    // Kotiba qo'lda topshiriq bermaydi — faqat fayldan (AI) yuklaydi
    const to = user?.can_assign_tasks ? '/topshiriqlar/yangi' : '/topshiriqlar/fayldan'
    return (
      <div className="card"><Empty icon={ClipboardList} title={t('Siz hali topshiriq bermagansiz')}>
        <Link to={to} className="btn soft sm" style={{ marginTop: 12 }}><ClipboardList /> {user?.can_assign_tasks ? t('Topshiriq berish') : t('Fayldan topshiriq yuklash (AI)')}</Link>
      </Empty></div>
    )
  }
  return (
    <div className="app-list">
      {items.map((tk) => {
        const s = tk.stats
        const pr = PRIORITIES[tk.priority]
        const done = s.total ? Math.round((100 * s.qabul_qilindi) / s.total) : 0
        return (
          // arxivda takroriy topshiriqning har bir bajarilgan davri alohida qator — o'sha davr bilan ochiladi
          <Link key={`${tk.id}-${tk.period_start || ''}`}
            to={`/topshiriqlar/berilgan/${tk.id}${tk.period_start ? `?period=${tk.period_start}` : ''}`}
            className={`card app-item p-${tk.priority}`}>
            <div className={`app-icon ${pr.tone}`}><ClipboardList /></div>
            <div className="app-body">
              <div className="app-top">
                <span className="app-title">{tk.title}</span>
                {tk.priority !== 'oddiy' && <span className={`pill ${tk.priority === 'shoshilinch' ? 'red' : 'amber'}`}>{pr.label}</span>}
                {tk.recurrence !== 'once' && <span className="pill gray"><Repeat size={12} /> {RECURRENCES[tk.recurrence]}</span>}
                {tk.period_start && <span className="pill green"><CalendarCheck size={12} /> {t('{date} dan', { date: fmtDate(tk.period_start) })}</span>}
                {!tk.is_active && <span className="pill gray"><Pause size={12} />{' '}{t("To'xtatilgan")}</span>}
                {s.bajarildi > 0 && <span className="needs">{t('{n} ta tekshirish kerak', { n: s.bajarildi })}</span>}
              </div>
              <div className="app-meta">
                <span><Users />{tk.audience_text} · {t('{n} ta xodim', { n: s.total })}</span>
                {tk.entered_by && tk.created_by !== user?.id && <span><User />{tk.created_by_name}</span>}
                {tk.deadline && <span><CalendarClock />{fmtDateTime(tk.deadline)}</span>}
                {s.overdue > 0 && <span className="text-danger"><AlarmClock /><b>{t("{n} ta muddati o'tgan", { n: s.overdue })}</b></span>}
              </div>
              <div className="ijro-row">
                <ProgressBar s={s} />
                <span className="ijro-pct"><b>{done}%</b> {t('qabul qilingan')}</span>
              </div>
            </div>
            <ChevronRight className="app-chevron" />
          </Link>
        )
      })}
    </div>
  )
}
