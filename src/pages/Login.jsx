import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BellRing, ClipboardList, Eye, EyeOff, FileCheck, Headset, LoaderCircle, Lock, LogIn, Stethoscope, User } from 'lucide-react'
import { useAuth } from '../auth'
import { Alert } from '../components/ui'
import { ORG_NAME, ORG_SHORT } from '../labels'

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
      setError(err.status === 401 ? "Login yoki parol noto'g'ri." : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="hero-brand"><div className="logo"><Stethoscope /></div>{ORG_NAME}</div>
        <div>
          <h2>Xodimlar portali: arizalar, topshiriqlar va murojaatlar bir joyda</h2>
          <p>Qog'ozsiz, tez va shaffof — har bir bosqich nazorat ostida.</p>
          <div className="hero-points">
            <div><FileCheck /> Arizalarni elektron rasmiylashtirish</div>
            <div><ClipboardList /> Rahbar topshiriqlari va ijro nazorati</div>
            <div><Headset /> AKT xizmatiga murojaat — sayt yoki Telegram orqali</div>
            <div><BellRing /> Har bir o'zgarish bo'yicha darhol xabar</div>
          </div>
        </div>
        <div style={{ color: 'rgba(255,255,255,.6)', fontSize: '.85rem' }}>© {new Date().getFullYear()} {ORG_NAME}</div>
      </section>

      <section className="login-side">
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div className="login-mobile-brand"><div className="logo"><Stethoscope /></div>{ORG_SHORT}</div>
          <form className="login-card" onSubmit={submit}>
            <div>
              <h1>Xush kelibsiz</h1>
              <p className="muted" style={{ marginTop: 6 }}>Tizimga kirish uchun login va parolingizni kiriting</p>
            </div>
            <label className="field">
              <span>Login</span>
              <div className="input-wrap">
                <User />
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" placeholder="Loginingiz" required autoFocus />
              </div>
            </label>
            <label className="field">
              <span>Parol</span>
              <div className="input-wrap">
                <Lock />
                <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="••••••••" required style={{ paddingRight: 46 }} />
                <button type="button" className="btn ghost sm icon eye" onClick={() => setShow(!show)} aria-label={show ? 'Parolni yashirish' : "Parolni ko'rsatish"}>
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error && <Alert kind="error">{error}</Alert>}
            <button className="btn primary lg block" disabled={busy}>
              {busy ? <><LoaderCircle className="spin" /> Kirilmoqda…</> : <><LogIn /> Kirish</>}
            </button>
            <p className="muted small" style={{ textAlign: 'center' }}>Login yoki parolni unutgan bo'lsangiz, administratorga murojaat qiling.</p>
            <p className="muted small login-legal">
              <Link to="/maxfiylik-siyosati">Maxfiylik siyosati</Link> · <Link to="/foydalanish-shartlari">Foydalanish shartlari</Link>
            </p>
          </form>
        </div>
      </section>
    </div>
  )
}
