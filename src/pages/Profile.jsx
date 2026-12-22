import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Briefcase, Building2, FileText, KeyRound, LogOut, Save, ShieldCheck, UserCog } from 'lucide-react'
import { get, patch, post } from '../api'
import { useAuth } from '../auth'
import { Avatar } from '../components/Layout'
import { Alert } from '../components/ui'
import TelegramConnect from '../components/TelegramConnect'
import { fmtDateTime, ROLES } from '../labels'
import { t } from '../i18n'

export default function Profile() {
  const { user, setUser, logout } = useAuth()
  const [info, setInfo] = useState({
    first_name: user.first_name, last_name: user.last_name, middle_name: user.middle_name, phone: user.phone,
    department: user.department || '', position: user.position || '',
  })
  const [deps, setDeps] = useState([])
  useEffect(() => { get('/departments/?is_active=true&page_size=200').then((d) => setDeps(d.results)).catch(() => {}) }, [])
  const [pw, setPw] = useState({ old_password: '', new_password: '', confirm: '' })
  const [msg, setMsg] = useState({})
  const { hash } = useLocation()

  // Menyudagi "Telegram bot" -> /profil#telegram: kartaga o'tish
  useEffect(() => {
    if (hash !== '#telegram') return
    const timer = setTimeout(() => document.getElementById('telegram')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)
    return () => clearTimeout(timer)
  }, [hash])

  const saveInfo = async (e) => {
    e.preventDefault()
    try {
      setUser(await patch('/auth/me/', { ...info, department: info.department || null }))
      setMsg({ info: ['success', t('Saqlandi.')] })
    } catch (err) {
      setMsg({ info: ['error', err.message] })
    }
  }

  const savePw = async (e) => {
    e.preventDefault()
    if (pw.new_password !== pw.confirm) return setMsg({ pw: ['error', t('Yangi parollar bir xil emas.')] })
    try {
      await post('/auth/change-password/', { old_password: pw.old_password, new_password: pw.new_password })
      setPw({ old_password: '', new_password: '', confirm: '' })
      setMsg({ pw: ['success', t("Parol o'zgartirildi.")] })
    } catch (err) {
      setMsg({ pw: ['error', err.message] })
    }
  }

  const bind = (state, set) => (k) => ({ value: state[k] || '', onChange: (e) => set({ ...state, [k]: e.target.value }) })
  const fi = bind(info, setInfo)
  const fp = bind(pw, setPw)

  const [consents, setConsents] = useState(null)
  useEffect(() => { get('/legal/my-consents/').then(setConsents).catch(() => setConsents([])) }, [])

  return (
    <>
      <div className="page-head"><h1>{t('Profil')}</h1></div>

      <div className="card profile-card" style={{ marginBottom: 18 }}>
        <Avatar user={user} className="lg" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>{user.full_name || user.username}</div>
          <div className="chips">
            <span className="tag">@{user.username}</span>
            <span className="tag on">{ROLES[user.role]}</span>
          </div>
          <div className="profile-meta">
            <span><Building2 size={15} /> {user.department_name || t("Bo'lim ko'rsatilmagan")}</span>
            <span><Briefcase size={15} /> {user.position || t("Lavozim ko'rsatilmagan")}</span>
          </div>
        </div>
        <button className="btn danger-outline" onClick={logout}><LogOut /> {t('Chiqish')}</button>
      </div>

      <div style={{ marginBottom: 18 }}><TelegramConnect /></div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form className="card stack" onSubmit={saveInfo}>
          <h2 style={{ margin: 0 }}><UserCog size={19} /> {t("Shaxsiy ma'lumotlar")}</h2>
          <label className="field"><span>{t('Familiya')}</span><input {...fi('last_name')} /></label>
          <label className="field"><span>{t('Ism')}</span><input {...fi('first_name')} /></label>
          <label className="field"><span>{t('Otasining ismi')}</span><input {...fi('middle_name')} /></label>
          <label className="field">
            <span>{t("Bo'lim")}</span>
            <select {...fi('department')} disabled={user.department_locked}>
              <option value="">{t("— Bo'limsiz —")}</option>
              {deps.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            {user.department_locked && <small className="hint">{t("Bo'limingizni faqat Admin o'zgartira oladi")}</small>}
          </label>
          <label className="field"><span>{t('Lavozim')}</span><input placeholder={t('Masalan: hamshira, shifokor')} maxLength={200} {...fi('position')} /></label>
          <label className="field"><span>{t('Telefon')}</span><input type="tel" placeholder="+998 __ ___ __ __" {...fi('phone')} /></label>
          {msg.info && <Alert kind={msg.info[0]}>{msg.info[1]}</Alert>}
          <div className="btn-group stretch"><button className="btn primary"><Save /> {t('Saqlash')}</button></div>
        </form>
        <form className="card stack" onSubmit={savePw}>
          <h2 style={{ margin: 0 }}><KeyRound size={19} /> {t("Parolni o'zgartirish")}</h2>
          <label className="field"><span>{t('Eski parol')}</span><input type="password" autoComplete="current-password" required {...fp('old_password')} /></label>
          <label className="field"><span>{t('Yangi parol')}</span><input type="password" autoComplete="new-password" required {...fp('new_password')} /><small className="hint">{t('Kamida 8 ta belgi')}</small></label>
          <label className="field"><span>{t('Yangi parol (takror)')}</span><input type="password" autoComplete="new-password" required {...fp('confirm')} /></label>
          {msg.pw && <Alert kind={msg.pw[0]}>{msg.pw[1]}</Alert>}
          <div className="btn-group stretch"><button className="btn primary"><KeyRound /> {t("Parolni o'zgartirish")}</button></div>
        </form>
      </div>

      <div className="card stack" style={{ marginTop: 18 }} id="maxfiylik">
        <h2 style={{ margin: 0 }}><ShieldCheck size={19} /> {t('Maxfiylik va rozilik')}</h2>
        <p className="muted small" style={{ margin: 0 }}>{t("Siz quyidagi hujjatlarga rozilik bergansiz. Roziligingizni qaytarib olish uchun Maxfiylik siyosatida ko'rsatilgan mas'ul shaxsga murojaat qiling.")}</p>
        <div className="consent-list">
          {(consents || []).map((c) => (
            <Link key={c.id} to={c.document.kind === 'privacy' ? '/maxfiylik-siyosati' : '/foydalanish-shartlari'} className="consent-row">
              {c.document.kind === 'privacy' ? <ShieldCheck /> : <FileText />}
              <span><b>{c.document.kind_display}</b> · {t('{v}-versiya', { v: c.document.version })}</span>
              <small>{fmtDateTime(c.accepted_at)} · {c.source_display}</small>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
