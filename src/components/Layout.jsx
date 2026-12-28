import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Gauge, BookOpen, GraduationCap,
  Bell, Building2, ClipboardCheck, FileWarning, ClipboardList, ClipboardPlus, FilePlus, FileText, Headset, House, KeyRound, LogOut, Menu,
  FileUp, MessageSquarePlus, Plus, Scale, Send, Tags, Users, X,
} from 'lucide-react'
import { get, patch } from '../api'
import { canSeeKpi } from '../pages/Kpi'
import { useAuth } from '../auth'
import { APP_NAME, canImportTasks, ROLES } from '../labels'
import MezonMark from './MezonMark'
import LangSwitch from './LangSwitch'
import { FestiveLayer, FestiveToggle, SantaHat } from '../festive'
import { t, useLang } from '../i18n'

const TITLES = [
  ['/topshiriqlar/yangi', 'Topshiriq berish'],
  ['/topshiriqlar/fayldan', 'Fayldan topshiriqlar'],
  ['/topshiriqlar/tekshirish', 'Hisobotlarni tekshirish'],
  ['/topshiriqlar/berilgan/', 'Topshiriq ijrosi'],
  ['/topshiriqlar/', 'Topshiriq'],
  ['/topshiriqlar', 'Topshiriqlar'],
  ['/murojaatlar/yangi', 'AKT ga murojaat'],
  ['/murojaatlar/hisobot', 'AKT hisoboti'],
  ['/murojaatlar/', 'Murojaat'],
  ['/murojaatlar', 'AKT murojaatlari'],
  ['/arizalar/yangi', 'Yangi ariza'],
  ['/arizalar/', 'Ariza'],
  ['/arizalar', 'Arizalar'],
  ['/tushuntirish-xatlari', 'Tushuntirish xatlari'],
  ['/ogohlantirishlarim', 'Ogohlantirishlarim'],
  ['/testlar', 'Kundalik test'],
  ['/qollanma', "Qo'llanma"],
  ['/bildirishnomalar', 'Bildirishnomalar'],
  ['/profil', 'Profil'],
  ['/admin/foydalanuvchilar', 'Foydalanuvchilar'],
  ['/admin/bolimlar', "Bo'limlar"],
  ['/admin/ariza-turlari', 'Ariza turlari'],
  ['/admin/huquqiy-hujjatlar', 'Huquqiy hujjatlar'],
  ['/maxfiylik-siyosati', 'Maxfiylik siyosati'],
  ['/foydalanish-shartlari', 'Foydalanish shartlari'],
]

export function Avatar({ user, className = '' }) {
  const letter = (user.display_name || user.username || '?')[0].toUpperCase()
  return <div className={`avatar ${className}`}>{letter}</div>
}

// "Yangi" tugmasi: ariza, murojaat, (rahbarga) topshiriq
function NewMenu({ user, className = '', children, up }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  const nav = useNavigate()
  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  const go = (to) => { setOpen(false); nav(to) }
  const items = [
    ['/arizalar/yangi', FilePlus, t('Ariza yozish'), t("Ta'til, ishga kirish va boshqalar"), 'tone-teal'],
    ['/murojaatlar/yangi', MessageSquarePlus, t('AKT ga murojaat'), t('Internet, kompyuter, printer…'), 'tone-blue'],
    ...(user.can_assign_tasks ? [['/topshiriqlar/yangi', ClipboardPlus, t('Topshiriq berish'), t('Xodimlarga topshiriq'), 'tone-violet']] : []),
    // Kotiba: topshiriqlarni ijro rejasi faylidan (AI) yuklaydi
    ...(!user.can_assign_tasks && canImportTasks(user) ? [['/topshiriqlar/fayldan', FileUp, t('Fayldan topshiriq yuklash (AI)'), t('Word, PDF yoki rasmdan'), 'tone-violet']] : []),
  ]
  return (
    <div className={`new-menu ${up ? 'up' : ''}`} ref={ref}>
      <button type="button" className={className} onClick={() => setOpen(!open)} aria-expanded={open}>{children}</button>
      {open && (
        <div className="new-pop card">
          {items.map(([to, Icon, label, sub, tone]) => (
            <button key={to} type="button" className="new-opt" onClick={() => go(to)}>
              <span className={`ni-icon ${tone}`}><Icon /></span>
              <span><b>{label}</b><small>{sub}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { user, setUser, logout } = useAuth()
  const { lang } = useLang()
  // Til tanlovini profilga ham saqlash — Telegram bot xabarlari shu tilda keladi
  useEffect(() => {
    if (user && user.lang !== lang) patch('/auth/me/', { lang }).then((u) => setUser({ ...user, ...u, lang })).catch(() => {})
  }, [user, lang, setUser])
  const [open, setOpen] = useState(false)
  const [counts, setCounts] = useState({})
  const unread = counts.unread || 0
  const loc = useLocation()
  const nav = useNavigate()

  useEffect(() => setOpen(false), [loc.pathname])

  // O'qilmagan bildirishnomalar soni: har 30 soniyada va o'zgarganda
  useEffect(() => {
    let alive = true
    const load = () => get('/notifications/counters/').then((d) => alive && setCounts(d)).catch(() => {})
    load()
    const timer = setInterval(load, 30000)
    window.addEventListener('notifications-changed', load)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('notifications-changed', load)
    }
  }, [loc.pathname])

  const isAdmin = user.role === 'admin'
  const canManage = user.can_manage // Admin va Kadr
  const found = TITLES.find(([p]) => loc.pathname.startsWith(p))?.[1]
  const title = found ? t(found) : APP_NAME
  const badge = unread > 99 ? '99+' : unread

  // not — shu yo'l ochiq bo'lsa band faol ko'rinmaydi (uning o'z bandi bor)
  const Item = ({ to, icon: Icon, children, end, count, not }) => (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-link ${isActive && !(not && loc.pathname.startsWith(not)) ? 'active' : ''}`}>
      <Icon />
      <span>{children}</span>
      {count > 0 && <span className="count">{count}</span>}
    </NavLink>
  )

  return (
    <div className={open ? 'menu-open' : ''}>
      <aside className="sidebar">
        <div className="sidebar-head">
          <div className="logo"><MezonMark /><SantaHat /></div>
          <div className="logo-text">{APP_NAME}<small>{t('Xodimlar portali')}</small></div>
          <button className="btn ghost icon sidebar-close" onClick={() => setOpen(false)} aria-label={t('Yopish')}><X /></button>
        </div>
        <nav>
          <NewMenu user={user} className="btn primary block nav-cta"><Plus /> {t('Yangi')}</NewMenu>
          <Item to="/" end icon={House}>{t('Bosh sahifa')}</Item>
          <Item to="/topshiriqlar" not="/topshiriqlar/tekshirish" icon={ClipboardList} count={counts.tasks}>{t('Topshiriqlar')}</Item>
          {user.can_assign_tasks && <Item to="/topshiriqlar/tekshirish" icon={ClipboardCheck} count={counts.review}>{t('Tekshirish')}</Item>}
          {user.can_assign_tasks || isAdmin ? (
            <Item to="/tushuntirish-xatlari" icon={FileWarning} count={(counts.explain_pending || 0) + (counts.explain_new || 0)}>{t('Tushuntirish xatlari')}</Item>
          ) : (user.receives_tasks || counts.explain_any) && (
            <Item to="/ogohlantirishlarim" icon={FileWarning} count={counts.explain_pending}>{t('Ogohlantirishlarim')}</Item>
          )}
          <Item to="/kpi" icon={Gauge}>{canSeeKpi(user) ? t('Xodimlar KPI') : t('Mening KPI')}</Item>
          <Item to="/testlar" icon={GraduationCap} count={counts.quiz}>{t('Kundalik test')}</Item>
          <Item to="/arizalar" icon={FileText} count={counts.applications}>{t('Arizalar')}</Item>
          <Item to="/murojaatlar" icon={Headset} count={counts.tickets}>{t('AKT murojaatlari')}</Item>
          <Item to="/bildirishnomalar" icon={Bell} count={badge}>{t('Bildirishnomalar')}</Item>
          {canManage && (
            <>
              <div className="nav-section">{t('Boshqaruv')}</div>
              <Item to="/admin/foydalanuvchilar" icon={Users}>{t('Foydalanuvchilar')}</Item>
              <Item to="/admin/bolimlar" icon={Building2}>{t("Bo'limlar")}</Item>
              <Item to="/admin/ariza-turlari" icon={Tags}>{t('Ariza turlari')}</Item>
              {isAdmin && <Item to="/admin/huquqiy-hujjatlar" icon={Scale}>{t('Huquqiy hujjatlar')}</Item>}
            </>
          )}
          <div className="nav-section">{t('Hisob')}</div>
          <Item to="/profil" icon={KeyRound}>{t('Profil va parol')}</Item>
          <Link to="/profil#telegram" className="nav-link"><Send /><span>{t('Telegram bot')}</span></Link>
          <Item to="/qollanma" icon={BookOpen}>{t("Qo'llanma")}</Item>
          <div className="nav-legal">
            <Link to="/maxfiylik-siyosati">{t('Maxfiylik siyosati')}</Link>
            <Link to="/foydalanish-shartlari">{t('Foydalanish shartlari')}</Link>
          </div>
        </nav>
        <div className="sidebar-foot">
          <div className="me">
            <Avatar user={user} />
            <div className="me-info">
              <div className="me-name">{user.full_name || user.username}</div>
              <div className="me-role">{ROLES[user.role]}{user.department_name ? ` · ${user.department_name}` : ''}</div>
            </div>
            <button className="btn ghost sm icon" onClick={logout} title={t('Chiqish')} aria-label={t('Chiqish')}><LogOut /></button>
          </div>
        </div>
      </aside>
      <div className="backdrop" onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="btn ghost icon menu-btn" onClick={() => setOpen(true)} aria-label={t('Menyu')}>
            <Menu />
          </button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-spacer" />
          <FestiveToggle />
          <LangSwitch />
          <NavLink to="/bildirishnomalar" className="btn ghost icon bell" aria-label={t('Bildirishnomalar')}>
            <Bell />
            {unread > 0 && <span className="dot">{badge}</span>}
          </NavLink>
        </header>
        <main className="content">
          {/* til almashganda sahifa qayta o'rnatiladi — backend matnlari ham yangi tilda keladi */}
          <Outlet key={lang} />
        </main>
      </div>

      <FestiveLayer />

      {/* Telefon uchun pastki menyu */}
      <nav className="bottom-nav">
        <NavLink to="/" end><House />{t('Bosh sahifa')}</NavLink>
        <NavLink to="/topshiriqlar">
          <ClipboardList />{t('Topshiriqlar')}
          {counts.tasks > 0 && <span className="bn-dot">{counts.tasks}</span>}
        </NavLink>
        <NewMenu user={user} className="fab-btn" up><span className="fab"><Plus /></span></NewMenu>
        <NavLink to="/murojaatlar">
          <Headset />{t('Murojaatlar')}
          {counts.tickets > 0 && <span className="bn-dot">{counts.tickets}</span>}
        </NavLink>
        <button onClick={() => setOpen(true)}><Menu />{t('Menyu')}</button>
      </nav>
    </div>
  )
}
