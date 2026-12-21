import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Gauge,
  Bell, Building2, ClipboardList, ClipboardPlus, FilePlus, FileText, Headset, House, KeyRound, LogOut, Menu,
  MessageSquarePlus, Plus, Scale, Send, Stethoscope, Tags, Users, X,
} from 'lucide-react'
import { get } from '../api'
import { canSeeKpi } from '../pages/Kpi'
import { useAuth } from '../auth'
import { ORG_SHORT, ROLES } from '../labels'

const TITLES = [
  ['/topshiriqlar/yangi', 'Topshiriq berish'],
  ['/topshiriqlar/fayldan', 'Fayldan topshiriqlar'],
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
  const letter = (user.first_name || user.last_name || user.username || '?')[0].toUpperCase()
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
    ['/arizalar/yangi', FilePlus, 'Ariza yozish', "Ta'til, ishga kirish va boshqalar", 'tone-teal'],
    ['/murojaatlar/yangi', MessageSquarePlus, 'AKT ga murojaat', 'Internet, kompyuter, printer…', 'tone-blue'],
    ...(user.can_assign_tasks ? [['/topshiriqlar/yangi', ClipboardPlus, 'Topshiriq berish', 'Xodimlarga topshiriq', 'tone-violet']] : []),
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
  const { user, logout } = useAuth()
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
    const t = setInterval(load, 30000)
    window.addEventListener('notifications-changed', load)
    return () => {
      alive = false
      clearInterval(t)
      window.removeEventListener('notifications-changed', load)
    }
  }, [loc.pathname])

  const isAdmin = user.role === 'admin'
  const canManage = user.can_manage // Admin va Kadr
  const title = TITLES.find(([p]) => loc.pathname.startsWith(p))?.[1] || ORG_SHORT
  const badge = unread > 99 ? '99+' : unread

  const Item = ({ to, icon: Icon, children, end, count }) => (
    <NavLink to={to} end={end} className="nav-link">
      <Icon />
      <span>{children}</span>
      {count > 0 && <span className="count">{count}</span>}
    </NavLink>
  )

  return (
    <div className={open ? 'menu-open' : ''}>
      <aside className="sidebar">
        <div className="sidebar-head">
          <div className="logo"><Stethoscope /></div>
          <div className="logo-text">{ORG_SHORT}<small>Xodimlar portali</small></div>
          <button className="btn ghost icon sidebar-close" onClick={() => setOpen(false)} aria-label="Yopish"><X /></button>
        </div>
        <nav>
          <NewMenu user={user} className="btn primary block nav-cta"><Plus /> Yangi</NewMenu>
          <Item to="/" end icon={House}>Bosh sahifa</Item>
          <Item to="/topshiriqlar" icon={ClipboardList} count={counts.tasks}>Topshiriqlar</Item>
          {canSeeKpi(user) && <Item to="/kpi" icon={Gauge}>Xodimlar KPI</Item>}
          <Item to="/arizalar" icon={FileText} count={counts.applications}>Arizalar</Item>
          <Item to="/murojaatlar" icon={Headset} count={counts.tickets}>AKT murojaatlari</Item>
          <Item to="/bildirishnomalar" icon={Bell} count={badge}>Bildirishnomalar</Item>
          {canManage && (
            <>
              <div className="nav-section">Boshqaruv</div>
              <Item to="/admin/foydalanuvchilar" icon={Users}>Foydalanuvchilar</Item>
              <Item to="/admin/bolimlar" icon={Building2}>Bo'limlar</Item>
              <Item to="/admin/ariza-turlari" icon={Tags}>Ariza turlari</Item>
              {isAdmin && <Item to="/admin/huquqiy-hujjatlar" icon={Scale}>Huquqiy hujjatlar</Item>}
            </>
          )}
          <div className="nav-section">Hisob</div>
          <Item to="/profil" icon={KeyRound}>Profil va parol</Item>
          <Link to="/profil#telegram" className="nav-link"><Send /><span>Telegram bot</span></Link>
          <div className="nav-legal">
            <Link to="/maxfiylik-siyosati">Maxfiylik siyosati</Link>
            <Link to="/foydalanish-shartlari">Foydalanish shartlari</Link>
          </div>
        </nav>
        <div className="sidebar-foot">
          <div className="me">
            <Avatar user={user} />
            <div className="me-info">
              <div className="me-name">{user.full_name || user.username}</div>
              <div className="me-role">{ROLES[user.role]}{user.department_name ? ` · ${user.department_name}` : ''}</div>
            </div>
            <button className="btn ghost sm icon" onClick={logout} title="Chiqish" aria-label="Chiqish"><LogOut /></button>
          </div>
        </div>
      </aside>
      <div className="backdrop" onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="btn ghost icon menu-btn" onClick={() => setOpen(true)} aria-label="Menyu">
            <Menu />
          </button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-spacer" />
          <NavLink to="/bildirishnomalar" className="btn ghost icon bell" aria-label="Bildirishnomalar">
            <Bell />
            {unread > 0 && <span className="dot">{badge}</span>}
          </NavLink>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>

      {/* Telefon uchun pastki menyu */}
      <nav className="bottom-nav">
        <NavLink to="/" end><House />Bosh sahifa</NavLink>
        <NavLink to="/topshiriqlar">
          <ClipboardList />Topshiriqlar
          {counts.tasks > 0 && <span className="bn-dot">{counts.tasks}</span>}
        </NavLink>
        <NewMenu user={user} className="fab-btn" up><span className="fab"><Plus /></span></NewMenu>
        <NavLink to="/murojaatlar">
          <Headset />Murojaatlar
          {counts.tickets > 0 && <span className="bn-dot">{counts.tickets}</span>}
        </NavLink>
        <button onClick={() => setOpen(true)}><Menu />Menyu</button>
      </nav>
    </div>
  )
}
