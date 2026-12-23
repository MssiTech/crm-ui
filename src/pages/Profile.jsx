import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Briefcase, Building2, Eye, EyeOff, FileText, KeyRound, LogOut, Save, ShieldCheck, UserCog } from 'lucide-react'
import { get, patch, post } from '../api'
import { useAuth } from '../auth'
import { Avatar } from '../components/Layout'
import { Alert } from '../components/ui'
import TelegramConnect from '../components/TelegramConnect'
import { fmtDateTime, ROLES } from '../labels'
import { t } from '../i18n'

// Parol maydoni: «ko'z» tugmasi bilan kiritilgan parolni ko'rish mumkin
function PasswordInput({ autoComplete, ...rest }) {
  const [show, setShow] = useState(false)
  return (
    <div className="input-wrap pw-wrap">
      <input type={show ? 'text' : 'password'} autoComplete={autoComplete} required style={{ paddingRight: 46 }} {...rest} />
      <button type="button" className="btn ghost sm icon eye" onClick={() => setShow(!show)}
        aria-label={show ? t('Parolni yashirish') : t("Parolni ko'rsatish")} title={show ? t('Parolni yashirish') : t("Parolni ko'rsatish")}>
        {show ? <EyeOff /> : <Eye />}
      </button>
    </div>
  )
}

export default function Profile() {
  const { user, setUser, logout } = useAuth()
  const [info, setInfo] = useState({
    first_name: user.first_name, last_name: user.last_name, middle_name: user.middle_name, phone: user.phone,
  })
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
      setUser(await patch('/auth/me/', info))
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
          {/* Bo'lim va lavozim — faqat ko'rish uchun: ularni Kadr yoki Admin «Foydalanuvchilar» sahifasida o'zgartiradi */}
          <label className="field"><span>{t("Bo'lim")}</span><input value={user.department_name || t("Bo'lim ko'rsatilmagan")} disabled readOnly /></label>
          <label className="field">
            <span>{t('Lavozim')}</span><input value={user.position || t("Lavozim ko'rsatilmagan")} disabled readOnly />
            <small className="hint">{t("Bo'lim va lavozimni faqat Kadr yoki Admin o'zgartiradi.")}</small>
          </label>
          <label className="field"><span>{t('Telefon')}</span><input type="tel" placeholder="+998 __ ___ __ __" {...fi('phone')} /></label>
          {msg.info && <Alert kind={msg.info[0]}>{msg.info[1]}</Alert>}
          <div className="btn-group stretch"><button className="btn primary"><Save /> {t('Saqlash')}</button></div>
        </form>
        <form className="card stack" onSubmit={savePw}>
          <h2 style={{ margin: 0 }}><KeyRound size={19} /> {t("Parolni o'zgartirish")}</h2>
          <div className="field"><span>{t('Eski parol')}</span><PasswordInput autoComplete="current-password" aria-label={t('Eski parol')} {...fp('old_password')} /></div>
          <div className="field"><span>{t('Yangi parol')}</span><PasswordInput autoComplete="new-password" aria-label={t('Yangi parol')} {...fp('new_password')} /><small className="hint">{t('Kamida 8 ta belgi')}</small></div>
          <div className="field"><span>{t('Yangi parol (takror)')}</span><PasswordInput autoComplete="new-password" aria-label={t('Yangi parol (takror)')} {...fp('confirm')} /></div>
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
