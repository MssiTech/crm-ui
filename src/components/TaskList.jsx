import { Link } from 'react-router-dom'
import { AlarmClock, CalendarClock, ChevronRight, ClipboardList, Repeat, User, UserCheck } from 'lucide-react'
import { dueText, fmtDateTime, isDueHot, PRIORITIES, RECURRENCES, TASK_STATUSES } from '../labels'
import Pill from './Pill'
import { Empty, Skeletons } from './ui'
import { t } from '../i18n'

// byAssignee: bitta topshiriq ijrochilari ro'yxati — sarlavha o'rnida ijrochi ismi
// actions(a): qator yonidagi tugmalar (rahbar: boshqaga o'tkazish / qaytarib olish)
export default function TaskList({ items, empty, emptyHint, showAssignee, byAssignee, actions }) {
  if (!items) return <Skeletons />
  if (!items.length) return <div className="card"><Empty icon={ClipboardList} title={empty || t("Topshiriqlar yo'q")}>{emptyHint}</Empty></div>
  return (
    <div className="app-list">
      {items.map((a) => {
        const pr = PRIORITIES[a.task.priority]
        const extra = actions?.(a)
        const row = (
          <Link key={a.id} to={`/topshiriqlar/${a.id}`} className={`card app-item p-${a.task.priority} ${a.is_overdue ? 'overdue' : ''}`}>
            <div className={`app-icon ${pr.tone}`}><ClipboardList /></div>
            <div className="app-body">
              <div className="app-top">
                <span className="app-title">{byAssignee ? a.assignee_name : a.task.title}</span>
                <Pill def={TASK_STATUSES[a.status]} />
                {a.is_co && <span className="pill violet">{t('Hamkor ijrochi')}</span>}
                {a.task.priority !== 'oddiy' && <span className={`pill ${a.task.priority === 'shoshilinch' ? 'red' : 'amber'}`}>{pr.label}</span>}
                {a.is_overdue && <span className="pill red solid"><AlarmClock size={13} />{' '}{t("Muddati o'tgan")}</span>}
                {a.ai_status === 'pending' && a.status === 'bajarildi' && <span className="pill violet">{t('AI tekshirmoqda')}</span>}
                {a.ai_status === 'waiting' && a.status === 'bajarildi' && <span className="pill amber">{t('AI tekshiruvini kutmoqda')}</span>}
                {a.ai_verdict === 'mos_emas' && <span className="pill red">{t('AI: mos emas')}</span>}
                {a.ai_verdict === 'qisman' && <span className="pill amber">{t('AI: qisman mos')}</span>}
                {a.allowed_actions.some((x) => x === 'accept') && <span className="needs">{t('Tekshirishingiz kerak')}</span>}
              </div>
              <div className="app-meta">
                {byAssignee
                  ? <span><UserCheck />{a.assignee_department || t("Bo'limsiz")}</span>
                  : showAssignee
                  ? <span><UserCheck />{a.assignee_name}{a.assignee_department ? ` · ${a.assignee_department}` : ''}</span>
                  : <span><User />{a.task.created_by_name}</span>}
                {a.task.recurrence !== 'once' && <span><Repeat />{RECURRENCES[a.task.recurrence]}</span>}
                {a.due_at && (
                  <span className={a.is_overdue || isDueHot(a) ? 'text-danger due-hot' : ''}>
                    <CalendarClock />{fmtDateTime(a.due_at)}
                    {['yangi', 'bajarilmoqda', 'qaytarildi'].includes(a.status) && <b>&nbsp;· {dueText(a.due_at)}</b>}
                  </span>
                )}
              </div>
            </div>
            <ChevronRight className="app-chevron" />
          </Link>
        )
        return extra ? <div key={a.id} className="app-row-actions">{row}<div className="row-btns">{extra}</div></div> : row
      })}
    </div>
  )
}
