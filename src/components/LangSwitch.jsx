import { Languages } from 'lucide-react'
import { LANGS, useLang } from '../i18n'

// Til tanlash: UZ / ЎЗ / RU
export default function LangSwitch({ className = '' }) {
  const { lang, setLang } = useLang()
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label="Til / Тил / Язык" translate="no">
      <Languages className="lang-icon" />
      {LANGS.map((l) => (
        <button
          key={l.code} type="button" title={l.label} lang={l.code}
          className={lang === l.code ? 'active' : ''} aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
        >
          {l.short}
        </button>
      ))}
    </div>
  )
}
