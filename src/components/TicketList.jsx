import { Link } from 'react-router-dom'
import {
  AppWindow, Building2, ChevronRight, CircleHelp, Clock, Headset, Image, MapPin, Monitor, Phone, Printer, Send, User, Wifi,
} from 'lucide-react'
import { relTime, TICKET_STATUSES } from '../labels'
import Pill from './Pill'
import { Empty, Skeletons } from './ui'

export const CATEGORY_ICONS = {
  internet: Wifi, kompyuter: Monitor, printer: Printer, dastur: AppWindow, telefon: Phone, boshqa: CircleHelp,
}

export default function TicketList({ items, empty = "Murojaatlar yo'q", emptyHint }) {
  if (!items) return <Skeletons />
  if (!items.length) return <div className="card"><Empty icon={Headset} title={empty}>{emptyHint}</Empty></div>
  return (
    <div className="app-list">
      {items.map((t) => {
        const Icon = CATEGORY_ICONS[t.category] || CircleHelp
        const cls = TICKET_STATUSES[t.status]?.cls
        return (
          <Link key={t.id} to={`/murojaatlar/${t.id}`} className={`card app-item t-${t.status}`}>
            <div className={`app-icon pill-bg ${cls}`}><Icon /></div>
            <div className="app-body">
              <div className="app-top">
                <span className="app-title">{t.category_display}</span>
                <span className="app-id">#{t.id}</span>
                <Pill def={TICKET_STATUSES[t.status]} />
                {t.allowed_actions.includes('take') && <span className="needs">Olish mumkin</span>}
                {t.allowed_actions.includes('confirm') && <span className="needs">Tasdiqlang</span>}
              </div>
              <div className="app-desc">{t.description}</div>
              <div className="app-meta">
                <span><User />{t.author_name}</span>
                {t.department_name && <span><Building2 />{t.department_name}</span>}
                {t.location && <span><MapPin />{t.location}</span>}
                {t.assignee_name && <span><Headset />{t.assignee_name}</span>}
                {t.photo_url && <span><Image />Rasm</span>}
                {t.source === 'telegram' && <span><Send />Telegram</span>}
                <span><Clock />{relTime(t.created_at)}</span>
              </div>
            </div>
            <ChevronRight className="app-chevron" />
          </Link>
        )
      })}
    </div>
  )
}
