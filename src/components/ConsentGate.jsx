import { useEffect, useState } from 'react'
import { Check, ChevronDown, FileText, LoaderCircle, LogOut, ShieldCheck } from 'lucide-react'
import { get, post } from '../api'
import { useAuth } from '../auth'
import { fmtDate, orgName } from '../labels'
import LangSwitch from './LangSwitch'
import LegalText from './LegalText'
import { Alert, Skeletons } from './ui'
import { t } from '../i18n'
import MezonMark from './MezonMark'

const AGREE = {
  privacy: "Maxfiylik siyosati bilan tanishdim va shaxsga doir ma'lumotlarim unda ko'rsatilgan maqsadlarda qayta ishlanishiga roziman",
  terms: "Foydalanish shartlarini o'qidim va ularga rioya qilishga roziman",
}

// Birinchi kirishda (yoki hujjat yangilanganda) tizimdan foydalanishdan oldin rozilik so'raydi.
export default function ConsentGate() {
  const { user, setUser, logout } = useAuth()
  const [docs, setDocs] = useState(null)
  const [open, setOpen] = useState({})
  const [agreed, setAgreed] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = () => get('/legal/accept/').then((d) => {
    setDocs(d.pending)
    setOpen(d.pending.length === 1 ? { [d.pending[0].id]: true } : {})
    setAgreed({})
  }).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const updated = docs?.some((d) => d.version > 1)
  const ready = docs?.length > 0 && docs.every((d) => agreed[d.id])

  const accept = async () => {
    setBusy(true)
    setError('')
    try {
      await post('/legal/accept/', { documents: docs.map((d) => d.id) })
      setUser({ ...user, consent_required: false })
    } catch (e) {
      setError(e.message)
      if (e.status === 409) load()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="consent-page">
      <div className="consent-box">
        <div className="consent-top">
          <div className="consent-brand"><div className="logo"><MezonMark /></div>{orgName()}</div>
          <LangSwitch />
        </div>
        <div className="card consent-card">
          <div className="consent-intro">
            <div className="legal-icon"><ShieldCheck /></div>
            <div>
              <h1>{updated ? t('Hujjatlar yangilandi') : t('Tizimdan foydalanishdan oldin')}</h1>
              <p className="muted">
                {user.display_name || user.username}, {updated
                  ? t('quyidagi hujjat yangilangan. Davom etish uchun yangi matn bilan tanishib, rozilik bering.')
                  : t("iltimos, quyidagi hujjatlar bilan tanishib chiqing va rozilik bering. Bu faqat bir marta so'raladi.")}
              </p>
            </div>
          </div>

          {!docs && !error && <Skeletons n={2} />}
          {docs?.map((d) => (
            <div key={d.id} className={`consent-doc ${open[d.id] ? 'open' : ''}`}>
              <button type="button" className="consent-doc-head" onClick={() => setOpen({ ...open, [d.id]: !open[d.id] })}>
                {d.kind === 'privacy' ? <ShieldCheck /> : <FileText />}
                <span><b>{d.title}</b><small>{t('{v}-versiya', { v: d.version })} · {fmtDate(d.published_at)}</small></span>
                <ChevronDown className="chev" />
              </button>
              {open[d.id] && <div className="consent-doc-body"><LegalText body={d.body} /></div>}
              <label className={`consent-check ${agreed[d.id] ? 'on' : ''}`}>
                <input type="checkbox" checked={!!agreed[d.id]} onChange={(e) => setAgreed({ ...agreed, [d.id]: e.target.checked })} />
                <span className="p-check"><Check /></span>
                <span>{AGREE[d.kind] ? t(AGREE[d.kind]) : t('«{title}» bilan tanishdim va roziman', { title: d.title })}</span>
              </label>
            </div>
          ))}

          {error && <Alert kind="error">{error}</Alert>}
          <div className="consent-actions">
            <button className="btn" onClick={logout}><LogOut /> {t('Rozi emasman, chiqish')}</button>
            <button className="btn primary" disabled={!ready || busy} onClick={accept}>
              {busy ? <LoaderCircle className="spin" /> : <Check />} {t('Qabul qilish va davom etish')}
            </button>
          </div>
          <p className="muted small">{t("Roziligingiz sanasi va vaqti tizimda qayd etiladi. Hujjatlarni istalgan vaqtda Profil sahifasidan ko'rishingiz mumkin.")}</p>
        </div>
      </div>
    </div>
  )
}
