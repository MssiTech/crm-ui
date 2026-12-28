import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlarmClock, ArrowRight, ClipboardCheck, ClipboardList, FileText, Headset, Inbox, Sparkles, ThumbsUp, Wrench,
} from 'lucide-react'
import { get } from '../api'
import { useAuth } from '../auth'
import AppList from '../components/AppList'
import TaskList from '../components/TaskList'
import GivenTaskList from '../components/GivenTaskList'
import TicketList from '../components/TicketList'
import { canImportTasks, isAkt } from '../labels'
import TelegramConnect from '../components/TelegramConnect'
import QuizCard from '../components/QuizCard'
import Rating from '../components/Rating'
import { t } from '../i18n'
import { NewYearCard } from '../festive'
import { ExplainBanner } from './Explanations'

function greeting() {
  const h = new Date().getHours()
  if (h < 11) return t('Xayrli tong')
  if (h < 18) return t('Xayrli kun')
  return t('Xayrli kech')
}

function Stat({ to, n, label, icon: Icon, tone, hero }) {
  return (
    <Link to={to} className={`card stat ${hero ? 'hero' : ''}`}>
      <div className={`stat-icon ${tone || ''}`}><Icon /></div>
      <div>
        <div className="num">{n ?? '–'}</div>
        <div className="lbl">{label}</div>
      </div>
    </Link>
  )
}

function Section({ icon: Icon, title, to, children }) {
  return (
    <section className="dash-section">
      <div className="section-title">
        <h2><Icon size={19} /> {title}</h2>
        <Link to={to} className="btn ghost sm">{t('Barchasi')} <ArrowRight /></Link>
      </div>
      {children}
    </section>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const akt = isAkt(user)
  const leader = user.can_assign_tasks || canImportTasks(user) // kotiba ham o'zi yuklagan topshiriqlar hisobotini tekshiradi
  const receives = user.receives_tasks // Bosh vrach topshiriq olmaydi, faqat beradi
  const [apps, setApps] = useState({})
  const [tasks, setTasks] = useState({})
  const [tickets, setTickets] = useState({})
  const [inbox, setInbox] = useState(null)
  const [myTasks, setMyTasks] = useState(null)
  const [review, setReview] = useState(null)
  const [given, setGiven] = useState(null)
  const [newTickets, setNewTickets] = useState(null)

  useEffect(() => {
    get('/applications/stats/').then(setApps)
    get('/task-assignments/stats/').then(setTasks)
    get('/tickets/stats/').then(setTickets)
    get('/applications/?box=inbox&page_size=5').then((d) => setInbox(d.results))
    if (receives) get('/task-assignments/?box=mine&open=1&page_size=5&ordering=due_at').then((d) => setMyTasks(d.results))
    else get('/tasks/?page_size=4').then((d) => setGiven(d.results))
    if (leader) get('/task-assignments/?box=given&status=bajarildi&page_size=5').then((d) => setReview(d.results))
    if (akt) get('/tickets/?box=new&page_size=5').then((d) => setNewTickets(d.results))
  }, [leader, akt, receives])

  const cards = [
    ...(receives
      ? [
          { to: '/topshiriqlar?box=mine', n: tasks.mine_open, label: t('Bajarilishi kerak topshiriqlar'), icon: ClipboardList, hero: true },
          { to: '/topshiriqlar?box=mine&state=overdue', n: tasks.mine_overdue, label: t("Muddati o'tgan"), icon: AlarmClock, tone: 'tone-red' },
        ]
      : [
          { to: '/topshiriqlar?box=given', n: tasks.given_open, label: t('Ijrodagi topshiriqlar'), icon: ClipboardList, hero: true },
          { to: '/topshiriqlar?box=given', n: tasks.given_overdue, label: t("Muddati o'tgan ijrolar"), icon: AlarmClock, tone: 'tone-red' },
        ]),
    ...(leader ? [{ to: '/topshiriqlar/tekshirish', n: tasks.given_review, label: t('Tekshirish kutilmoqda'), icon: ClipboardCheck, tone: 'tone-amber' }] : []),
    { to: '/arizalar?box=inbox', n: apps.inbox, label: t("Ko'rib chiqiladigan arizalar"), icon: Inbox, tone: 'tone-teal' },
    { to: '/arizalar?box=mine', n: apps.mine, label: t('Mening arizalarim'), icon: FileText, tone: 'tone-violet' },
    ...(akt
      ? [
          { to: '/murojaatlar?box=new', n: tickets.new, label: t('Yangi murojaatlar'), icon: Sparkles, tone: 'tone-blue' },
          { to: '/murojaatlar?box=assigned', n: tickets.assigned_active, label: t('Mening ishlarim'), icon: Wrench, tone: 'tone-amber' },
        ]
      : [{ to: '/murojaatlar?box=mine', n: tickets.mine_active, label: t('Ochiq murojaatlarim'), icon: Headset, tone: 'tone-blue' }]),
    ...(tickets.mine_to_confirm ? [{ to: '/murojaatlar?box=mine&status=hal_qilindi', n: tickets.mine_to_confirm, label: t('Tasdiqlashingiz kerak'), icon: ThumbsUp, tone: 'tone-green' }] : []),
  ]

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greeting()}, {user.first_name || user.username}!</h1>
          <div className="sub">{t('Bugungi ishlaringiz bir qarashda')}</div>
        </div>
      </div>

      <ExplainBanner />
      <QuizCard user={user} />
      <NewYearCard user={user} />

      <TelegramConnect variant="banner" />

      <div className="stats auto">
        {cards.map((c) => <Stat key={c.label} {...c} />)}
      </div>

      <div className="dash-grid">
        <Rating />
        {akt && (
          <Section icon={Sparkles} title={t('Yangi AKT murojaatlari')} to="/murojaatlar?box=new">
            <TicketList items={newTickets} empty={t("Yangi murojaat yo'q")} emptyHint={t('Hamma murojaatlar olingan 👍')} />
          </Section>
        )}
        {receives ? (
          <Section icon={ClipboardList} title={t('Mening topshiriqlarim')} to="/topshiriqlar?box=mine">
            <TaskList items={myTasks} empty={t("Ochiq topshiriq yo'q")} emptyHint={t('Sizga berilgan barcha topshiriqlar bajarilgan')} />
          </Section>
        ) : (
          <Section icon={ClipboardList} title={t('Bergan topshiriqlarim')} to="/topshiriqlar?box=given">
            <GivenTaskList items={given} />
          </Section>
        )}
        {leader && (
          <Section icon={ClipboardCheck} title={t('Tekshirish kutayotgan ijrolar')} to="/topshiriqlar/tekshirish">
            <TaskList items={review} showAssignee empty={t("Tekshiriladigan hisobot yo'q")} />
          </Section>
        )}
        <Section icon={Inbox} title={t('Sizdan amal kutayotgan arizalar')} to="/arizalar?box=inbox">
          <AppList items={inbox} empty={t("Hammasi ko'rib chiqilgan")} emptyHint={t("Hozircha sizdan amal kutayotgan ariza yo'q")} />
        </Section>
      </div>
    </>
  )
}
