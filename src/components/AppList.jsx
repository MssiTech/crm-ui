import { Link } from 'react-router-dom'
import { Building2, CalendarDays, ChevronRight, Clock, FileText, FolderOpen, MapPin, User } from 'lucide-react'
import { fmtDate, fmtDateTime, STAGES } from '../labels'
import StatusBadge from './StatusBadge'
import { Empty, Skeletons } from './ui'
import { t } from '../i18n'

const TONE = { jarayonda: 'tone-blue', qaytarilmoqda: 'tone-amber', qaytarildi: 'tone-red', tasdiqlandi: 'tone-green' }

export default function AppList({ items, empty, emptyHint }) {
  if (!items) return <Skeletons />
  if (!items.length) {
    return <div className="card"><Empty icon={FolderOpen} title={empty || t("Arizalar yo'q")}>{emptyHint}</Empty></div>
  }
  return (
    <div className="app-list">
      {items.map((a) => (
        <Link key={a.id} to={`/arizalar/${a.id}`} className={`card app-item s-${a.status}`}>
          <div className={`app-icon ${TONE[a.status]}`}><FileText /></div>
          <div className="app-body">
            <div className="app-top">
              <span className="app-title">{a.type_name}</span>
              <span className="app-id" title={a.reg_number ? t('Tizimdagi #{id}', { id: a.id }) : undefined}>{a.reg_number ? `№ ${a.reg_number}` : `#${a.id}`}</span>
              <StatusBadge status={a.status} />
              {a.allowed_actions.length > 0 && <span className="needs">{t('Sizdan amal kutilmoqda')}</span>}
            </div>
            <div className="app-meta">
              <span><User />{a.author_name}</span>
              {a.department_name && <span><Building2 />{a.department_name}</span>}
              <span><CalendarDays />{fmtDate(a.start_date)}{a.end_date ? ` — ${fmtDate(a.end_date)}` : ''}</span>
              <span><MapPin />{STAGES[a.stage]}</span>
              <span><Clock />{fmtDateTime(a.updated_at)}</span>
            </div>
          </div>
          <ChevronRight className="app-chevron" />
        </Link>
      ))}
    </div>
  )
}
