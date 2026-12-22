import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Camera, ChevronLeft, LoaderCircle, MapPin, Send, X } from 'lucide-react'
import { get, upload } from '../api'
import { CATEGORY_ICONS } from '../components/TicketList'
import { Alert } from '../components/ui'
import { t } from '../i18n'

export default function NewTicket() {
  const nav = useNavigate()
  const [cats, setCats] = useState([])
  const [f, setF] = useState({ category: '', description: '', location: '' })
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { get('/tickets/categories/').then(setCats) }, [])
  useEffect(() => {
    if (!photo) return setPreview('')
    const u = URL.createObjectURL(photo)
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [photo])

  const submit = async (e) => {
    e.preventDefault()
    if (!f.category) return setError(t('Muammo turini tanlang.'))
    setBusy(true)
    setError('')
    try {
      const created = await upload('/tickets/', { ...f, photo })
      nav(`/murojaatlar/${created.id}`, { replace: true, state: { created: true } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/murojaatlar" className="back-link"><ChevronLeft /> {t('Murojaatlar')}</Link>
      <div className="page-head">
        <div><h1>{t('AKT ga murojaat')}</h1><div className="sub">{t("Murojaat barcha AKT xodimlariga boradi, birinchi bo'sh xodim oladi")}</div></div>
      </div>
      <form className="card stack narrow-form" onSubmit={submit}>
        <div className="field">
          <span>{t('Muammo turi')}</span>
          <div className="cat-grid">
            {cats.map((c) => {
              const Icon = CATEGORY_ICONS[c.value]
              return (
                <button type="button" key={c.value} className={`cat ${f.category === c.value ? 'on' : ''}`}
                  onClick={() => { setF({ ...f, category: c.value }); setError('') }}>
                  <span className="cat-icon"><Icon /></span>{t(c.label)}
                </button>
              )
            })}
          </div>
        </div>
        <label className="field">
          <span>{t('Muammoni yozing')}</span>
          <textarea rows={4} required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })}
            placeholder={t("Masalan: Ertalabdan beri internet ishlamayapti, kompyuterda «Tarmoq yo'q» deb chiqyapti.")} />
        </label>
        <label className="field">
          <span><MapPin size={15} style={{ verticalAlign: -2 }} /> {t('Xona / joy')} <span className="muted" style={{ fontWeight: 500 }}>{t('— ixtiyoriy')}</span></span>
          <input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder={t('Masalan: 2-qavat, 214-xona')} maxLength={200} />
        </label>
        <div className="field">
          <span>{t('Rasm')} <span className="muted" style={{ fontWeight: 500 }}>{t('— ixtiyoriy (ekrandagi xato, qurilma)')}</span></span>
          {preview ? (
            <div className="photo-preview">
              <img src={preview} alt="" />
              <button type="button" className="btn sm" onClick={() => setPhoto(null)}><X /> {t('Olib tashlash')}</button>
            </div>
          ) : (
            <label className="photo-drop">
              <input type="file" accept="image/*" hidden onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
              <Camera /> {t('Rasm tanlash yoki suratga olish')}
            </label>
          )}
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        <div className="btn-group stretch">
          <button className="btn primary lg" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Send />} {t('Yuborish')}</button>
        </div>
      </form>
    </>
  )
}
