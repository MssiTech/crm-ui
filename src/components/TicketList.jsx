import { Link } from 'react-router-dom'
import {
  AppWindow, Building2, ChevronRight, CircleHelp, Clock, Headset, Image, MapPin, Monitor, Phone, Printer, Send, User, Wifi,
} from 'lucide-react'
import { relTime, TICKET_STATUSES } from '../labels'
import Pill from './Pill'
import { Empty, Skeletons } from './ui'
import { t } from '../i18n'

export const CATEGORY_ICONS = {
  internet: Wifi, kompyuter: Monitor, printer: Printer, dastur: AppWindow, telefon: Phone, boshqa: CircleHelp,
}

export default function TicketList({ items, empty, emptyHint }) {
  if (!items) return <Skeletons />
  if (!items.length) return <div className="card"><Empty icon={Headset} title={empty || t("Murojaatlar yo'q")}>{emptyHint}</Empty></div>
  return (
    <div className="app-list">
      {items.map((tk) => {
        const Icon = CATEGORY_ICONS[tk.category] || CircleHelp
        const cls = TICKET_STATUSES[tk.status]?.cls
        return (
          <Link key={tk.id} to={`/murojaatlar/${tk.id}`} className={`card app-item t-${tk.status}`}>
            <div className={`app-icon pill-bg ${cls}`}><Icon /></div>
            <div className="app-body">
              <div className="app-top">
                <span className="app-title">{t(tk.category_display)}</span>
                <span className="app-id">#{tk.id}</span>
                <Pill def={TICKET_STATUSES[tk.status]} />
                {tk.allowed_actions.includes('take') && <span className="needs">{t('Olish mumkin')}</span>}
                {tk.allowed_actions.includes('confirm') && <span className="needs">{t('Tasdiqlang')}</span>}
              </div>
              <div className="app-desc">{tk.description}</div>
              <div className="app-meta">
                <span><User />{tk.author_name}</span>
                {tk.department_name && <span><Building2 />{tk.department_name}</span>}
                {tk.location && <span><MapPin />{tk.location}</span>}
                {tk.assignee_name && <span><Headset />{tk.assignee_name}</span>}
                {tk.photo_url && <span><Image />{t('Rasm')}</span>}
                {tk.source === 'telegram' && <span><Send />Telegram</span>}
                <span><Clock />{relTime(tk.created_at)}</span>
              </div>
            </div>
            <ChevronRight className="app-chevron" />
          </Link>
        )
      })}
    </div>
  )
}
