import { useCallback, useEffect, useState } from 'react'
import { Eye, FileText, History, Megaphone, Pencil, ShieldCheck, Users } from 'lucide-react'
import { get, post } from '../../api'
import LegalText from '../../components/LegalText'
import { Confirm } from '../../components/Modal'
import { Alert, Skeletons } from '../../components/ui'
import { fmtDateTime } from '../../labels'
import { t } from '../../i18n'

const ICONS = { privacy: ShieldCheck, terms: FileText }

export default function Legal() {
  const [data, setData] = useState(null)
  const [kind, setKind] = useState('privacy')
  const [form, setForm] = useState(null) // {title, body}
  const [preview, setPreview] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => get('/legal/admin/').then(setData), [])
  useEffect(() => { load() }, [load])

  if (!data) return <Skeletons n={3} />
  const versions = data.documents.filter((d) => d.kind === kind)
  const current = versions.find((d) => data.current.includes(d.id))
  const pct = current ? Math.round((100 * current.consents_count) / Math.max(1, data.active_users)) : 0

  const publish = async () => {
    setConfirm(false)
    try {
      const d = await post('/legal/admin/', { kind, ...form })
      setForm(null)
      setMsg(['success', t("{v}-versiya e'lon qilindi. Barcha xodimlardan keyingi kirishda qayta rozilik so'raladi.", { v: d.version })])
      // Admin ham yangi versiyaga rozilik berishi kerak — sahifa rozilik oynasiga o'tadi
      window.location.reload()
    } catch (e) {
      setMsg(['error', e.message])
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Huquqiy hujjatlar')}</h1>
          <div className="sub">{t('Maxfiylik siyosati va foydalanish shartlari. Xodimlar birinchi kirishda rozilik beradi.')}</div>
        </div>
      </div>
      <div className="tabs">
        {data.kinds.map((k) => {
          const Icon = ICONS[k.value]
          return <button key={k.value} className={kind === k.value ? 'active' : ''} onClick={() => { setKind(k.value); setForm(null); setMsg(null) }}><Icon />{t(k.label)}</button>
        })}
      </div>

      {msg && <Alert kind={msg[0]} style={{ marginBottom: 16 }}>{msg[1]}</Alert>}

      {current && !form && (
        <>
          <div className="stats auto">
            <div className="card stat"><div className="stat-icon tone-teal"><FileText /></div><div><div className="num">{current.version}</div><div className="lbl">{t('Amaldagi versiya')} · {fmtDateTime(current.published_at)}</div></div></div>
            <div className="card stat"><div className="stat-icon tone-green"><Users /></div><div><div className="num">{current.consents_count} / {data.active_users}</div><div className="lbl">{t('Rozilik bergan xodimlar')} ({pct}%)</div></div></div>
          </div>
          <div className="card legal-doc">
            <div className="legal-admin-head">
              <h2 style={{ margin: 0 }}>{current.title}</h2>
              <button className="btn primary" onClick={() => setForm({ title: current.title, body: current.body })}><Pencil /> {t('Tahrirlash')}</button>
            </div>
            <LegalText body={current.body} />
          </div>
        </>
      )}

      {form && (
        <div className="card stack">
          <Alert>
            {t("E'lon qilingan matn o'zgartirilmaydi — rozilik aynan o'sha matnga berilgan. Tahrir yangi versiya sifatida e'lon qilinadi va barcha xodimlardan (sizdan ham) qayta rozilik so'raladi. Matnni e'lon qilishdan oldin yurist ko'rib chiqishi tavsiya etiladi.")}
          </Alert>
          <label className="field"><span>{t('Sarlavha')}</span><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <div className="segmented" style={{ alignSelf: 'flex-start' }}>
            <button type="button" className={!preview ? 'active' : ''} onClick={() => setPreview(false)}><Pencil size={15} /> {t('Matn')}</button>
            <button type="button" className={preview ? 'active' : ''} onClick={() => setPreview(true)}><Eye size={15} /> {t("Ko'rinishi")}</button>
          </div>
          {preview ? <div className="legal-preview"><LegalText body={form.body} /></div> : (
            <label className="field">
              <textarea rows={22} className="mono" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
              <small className="hint">{t("«## » bilan boshlangan qator — bo'lim sarlavhasi, «- » — ro'yxat bandi, bo'sh qator — yangi xatboshi. [Kvadrat qavs] ichidagilarni to'ldiring.")}</small>
            </label>
          )}
          <div className="btn-group">
            <button className="btn" onClick={() => setForm(null)}>{t('Bekor qilish')}</button>
            <button className="btn primary" disabled={form.body.trim().length < 50 || !form.title.trim()} onClick={() => setConfirm(true)}><Megaphone /> {t("Yangi versiyani e'lon qilish")}</button>
          </div>
        </div>
      )}

      {versions.length > 1 && (
        <div className="card flush report-block" style={{ marginTop: 18 }}>
          <div className="card-head pad"><h2><History size={19} /> {t('Versiyalar tarixi')}</h2></div>
          <div className="table-wrap">
            <table className="responsive">
              <thead><tr><th>{t('Versiya')}</th><th>{t('Sarlavha')}</th><th>{t("E'lon qilingan")}</th><th>{t('Kim')}</th><th>{t('Roziliklar')}</th></tr></thead>
              <tbody>
                {versions.map((d) => (
                  <tr key={d.id}>
                    <td className="primary-cell"><b>v{d.version}</b>{data.current.includes(d.id) && <span className="pill teal" style={{ marginLeft: 8 }}>{t('amalda')}</span>}</td>
                    <td data-label={t('Sarlavha')}>{d.title}</td>
                    <td data-label={t("E'lon qilingan")}>{fmtDateTime(d.published_at)}</td>
                    <td data-label={t('Kim')}>{d.published_by_name || t('Tizim')}</td>
                    <td data-label={t('Roziliklar')}>{d.consents_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {confirm && (
        <Confirm title={t("Yangi versiyani e'lon qilasizmi?")} icon={Megaphone} confirmLabel={t("Ha, e'lon qilish")}
          text={t("Barcha {n} ta faol xodimdan keyingi kirishda qayta rozilik so'raladi. Rozilik bermaguncha ular tizimdan foydalana olmaydi.", { n: data.active_users })}
          onConfirm={publish} onClose={() => setConfirm(false)} />
      )}
    </>
  )
}
