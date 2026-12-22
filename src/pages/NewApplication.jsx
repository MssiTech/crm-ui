import { useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronLeft, Info } from 'lucide-react'
import { post } from '../api'
import { useAuth } from '../auth'
import AppForm from '../components/AppForm'
import { t } from '../i18n'

export default function NewApplication() {
  const { user } = useAuth()
  const nav = useNavigate()

  // Bo'lim boshlig'i va bo'limsiz xodimlar arizasi to'g'ridan-to'g'ri Kadrga boradi
  const toKadr = user.role === 'bolim_boshligi' || !user.department
  const route = toKadr
    ? [t("Kadrlar bo'limi"), t('Bosh vrach'), t('Tasdiqlandi')]
    : [t("Bo'lim boshlig'i"), t("Kadrlar bo'limi"), t('Bosh vrach'), t('Tasdiqlandi')]

  return (
    <>
      <button className="back-link btn ghost sm" style={{ paddingLeft: 0 }} onClick={() => nav(-1)}><ChevronLeft /> {t('Orqaga')}</button>
      <div className="page-head" style={{ marginTop: 0 }}>
        <div>
          <h1>{t('Yangi ariza')}</h1>
          <div className="sub row" style={{ gap: 6 }}>
            <Info size={15} /> {t("Ariza yo'li:")}
            {route.map((r, i) => (
              <span key={r} className="row" style={{ gap: 6 }}>{r}{i < route.length - 1 && <ArrowRight size={14} />}</span>
            ))}
          </div>
        </div>
      </div>
      <AppForm
        submitLabel={t('Arizani yuborish')}
        onSubmit={async (data) => {
          const app = await post('/applications/', data)
          nav(`/arizalar/${app.id}`, { replace: true })
        }}
        onCancel={() => nav(-1)}
      />
    </>
  )
}
