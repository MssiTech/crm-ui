import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BellRing, ClipboardList, Eye, EyeOff, FileCheck, Headset, LoaderCircle, Lock, LogIn, User } from 'lucide-react'
import { useAuth } from '../auth'
import { Alert } from '../components/ui'
import { APP_NAME, orgName } from '../labels'
import MezonMark from '../components/MezonMark'
import LangSwitch from '../components/LangSwitch'
import { t } from '../i18n'

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(username.trim(), password)
      nav('/', { replace: true })
    } catch (err) {
      setError(t(err.status === 401 ? "Login yoki parol noto'g'ri." : err.message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="hero-brand"><div className="logo"><MezonMark /></div><div>{APP_NAME}<small>{orgName()}</small></div></div>
        <div>
          <h2>{t('Xodimlar portali: arizalar, topshiriqlar va murojaatlar bir joyda')}</h2>
          <p>{t("Qog'ozsiz, tez va shaffof — har bir bosqich nazorat ostida.")}</p>
          <div className="hero-points">
            <div><FileCheck /> {t('Arizalarni elektron rasmiylashtirish')}</div>
            <div><ClipboardList /> {t('Rahbar topshiriqlari va ijro nazorati')}</div>
            <div><Headset /> {t('AKT xizmatiga murojaat — sayt yoki Telegram orqali')}</div>
            <div><BellRing /> {t("Har bir o'zgarish bo'yicha darhol xabar")}</div>
          </div>
        </div>
        <div style={{ color: 'rgba(255,255,255,.6)', fontSize: '.85rem' }}>© {new Date().getFullYear()} {orgName()}</div>
      </section>

      <section className="login-side">
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div className="login-lang"><LangSwitch /></div>
          <div className="login-mobile-brand"><div className="logo"><MezonMark /></div>{APP_NAME}</div>
          <form className="login-card" onSubmit={submit}>
            <div>
              <h1>{t('Xush kelibsiz')}</h1>
              <p className="muted" style={{ marginTop: 6 }}>{t('Tizimga kirish uchun login va parolingizni kiriting')}</p>
            </div>
            <label className="field">
              <span>{t('Login')}</span>
              <div className="input-wrap">
                <User />
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" placeholder={t('Loginingiz')} required autoFocus />
              </div>
            </label>
            <label className="field">
              <span>{t('Parol')}</span>
              <div className="input-wrap">
                <Lock />
                <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="••••••••" required style={{ paddingRight: 46 }} />
                <button type="button" className="btn ghost sm icon eye" onClick={() => setShow(!show)} aria-label={show ? t('Parolni yashirish') : t("Parolni ko'rsatish")}>
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error && <Alert kind="error">{error}</Alert>}
            <button className="btn primary lg block" disabled={busy}>
              {busy ? <><LoaderCircle className="spin" /> {t('Kirilmoqda…')}</> : <><LogIn /> {t('Kirish')}</>}
            </button>
            <p className="muted small" style={{ textAlign: 'center' }}>{t("Login yoki parolni unutgan bo'lsangiz, administratorga murojaat qiling.")}</p>
            <p className="muted small login-legal">
              <Link to="/maxfiylik-siyosati">{t('Maxfiylik siyosati')}</Link> · <Link to="/foydalanish-shartlari">{t('Foydalanish shartlari')}</Link>
            </p>
          </form>
        </div>
      </section>
    </div>
  )
}
