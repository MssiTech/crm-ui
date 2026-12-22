import { Component } from 'react'
import { t } from '../i18n'

// Kutilmagan xatoda oq ekran o'rniga tushunarli xabar va «Qayta yuklash» tugmasi
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Ilovada xato:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crash" translate="no">
        <div className="card crash-card">
          <h1>{t('Sahifada xatolik yuz berdi')}</h1>
          <p className="muted">
            {t("Sahifani qayta yuklang. Agar brauzerda tarjima (Google Translate va boshqalar) yoqilgan bo'lsa, uni shu sayt uchun o'chirib qo'ying — tizimning o'zida o'zbek (lotin, kirill) va rus tillari bor.")}
          </p>
          <div className="crash-actions">
            <button className="btn primary" onClick={() => window.location.reload()}>{t('Qayta yuklash')}</button>
            <button className="btn" onClick={() => { window.location.href = '/' }}>{t('Bosh sahifa')}</button>
          </div>
          {/* Sababni aniqlash uchun: AKT xodimiga shu matnni yuborish mumkin */}
          <details className="crash-details">
            <summary className="muted small">{t('Batafsil (AKT uchun)')}</summary>
            <pre>{window.location.pathname}{'\n'}{String(this.state.error?.message || this.state.error)}</pre>
          </details>
        </div>
      </div>
    )
  }
}
