import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, FileText, ShieldCheck } from 'lucide-react'
import { get } from '../api'
import LegalText from '../components/LegalText'
import { Alert, Skeletons } from '../components/ui'
import { fmtDate, orgName } from '../labels'
import LangSwitch from '../components/LangSwitch'
import { t } from '../i18n'
import MezonMark from '../components/MezonMark'

export const LEGAL_PATHS = { privacy: '/maxfiylik-siyosati', terms: '/foydalanish-shartlari' }

// Maxfiylik siyosati / Foydalanish shartlari. standalone — tizimga kirmagan holda (kirish sahifasidan)
export default function LegalPage({ kind, standalone }) {
  const [doc, setDoc] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setDoc(null)
    get(`/legal/?kind=${kind}`).then((d) => setDoc(d[0] || false)).catch((e) => setError(e.message))
  }, [kind])

  const other = kind === 'privacy' ? ['terms', t('Foydalanish shartlari')] : ['privacy', t('Maxfiylik siyosati')]
  const Icon = kind === 'privacy' ? ShieldCheck : FileText

  const content = error ? <Alert kind="error">{error}</Alert> : doc === null ? <Skeletons n={4} /> : !doc ? (
    <Alert>{t("Hujjat hali e'lon qilinmagan.")}</Alert>
  ) : (
    <article className="card legal-doc">
      <div className="legal-head">
        <div className="legal-icon"><Icon /></div>
        <div>
          <h1>{doc.title}</h1>
          <div className="muted small">{t('{v}-versiya · {date} dan amalda', { v: doc.version, date: fmtDate(doc.published_at) })}</div>
        </div>
      </div>
      <LegalText body={doc.body} />
      <div className="legal-foot">
        <Link to={LEGAL_PATHS[other[0]]}>{other[1]} →</Link>
      </div>
    </article>
  )

  if (!standalone) return <div className="legal-wrap">{content}</div>
  return (
    <div className="legal-standalone">
      <header>
        <div className="hero-brand"><div className="logo"><MezonMark /></div>{orgName()}</div>
        <div className="row" style={{ gap: 8 }}>
          <LangSwitch />
          <Link to="/" className="btn ghost sm"><ChevronLeft /> {t('Kirish sahifasi')}</Link>
        </div>
      </header>
      <div className="legal-wrap">{content}</div>
    </div>
  )
}
