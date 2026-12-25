import { TriangleAlert } from 'lucide-react'
import { t } from '../i18n'

// Hisobot qayta-qayta qaytarilganda avtomatik intizomiy ogohlantirish bosqichlari (backend: tasks/services.WARN_STEPS)
export const WARN_LEVELS = {
  hayfsan: { label: 'Hayfsan', law: 'Mehnat kodeksi, 312-modda' },
  fine30: { label: "Jarima — o'rtacha oylik ish haqining 30 foizi", law: 'Mehnat kodeksi, 312-modda' },
  fine50: { label: "Jarima — o'rtacha oylik ish haqining 50 foizi", law: "Mehnat kodeksi, 312-modda; ichki mehnat tartibi qoidalari" },
  dismissal: { label: 'Mehnat shartnomasini bekor qilish', law: 'Mehnat kodeksi, 161-modda 2-qism 4-band' },
}

export function warnLevel(returns) {
  if (returns >= 5) return 'dismissal'
  if (returns === 4) return 'fine50'
  if (returns === 3) return 'fine30'
  if (returns === 2) return 'hayfsan'
  return null
}

export const warnLabel = (level) => (WARN_LEVELS[level] ? t(WARN_LEVELS[level].label) : '')
export const warnLaw = (level) => (WARN_LEVELS[level] ? t(WARN_LEVELS[level].law) : '')

// Rahbarga qaytarish oldidan: bu nechanchi qaytarish va xodimga qanday ogohlantirish ketadi
export function ReturnWarnNote({ returns = 0 }) {
  const n = returns + 1
  const level = warnLevel(n)
  if (!level) {
    return <div className="muted small return-warn-note">{t("2-qaytarishdan boshlab xodimga avtomatik intizomiy ogohlantirish yuboriladi: hayfsan → 30% jarima → 50% jarima → mehnat shartnomasini bekor qilish.")}</div>
  }
  return (
    <div className="explain-note return-warn-note">
      <TriangleAlert size={14} style={{ verticalAlign: -2 }} />{' '}
      {t('Bu {n}-qaytarish. Xodimga avtomatik ogohlantirish yuboriladi: «{label}» ({law}) va undan tushuntirish xati so\'raladi.',
        { n, label: warnLabel(level), law: warnLaw(level) })}
    </div>
  )
}
