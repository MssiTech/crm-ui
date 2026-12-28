import { useEffect, useState } from 'react'
import { Eye, LoaderCircle, Send } from 'lucide-react'
import { get } from '../api'
import { useAuth } from '../auth'
import { capitalize, renderTemplate, templateValues, usesDate, usesReason } from '../templating'
import Letter from './Letter'
import { Alert } from './ui'
import { t } from '../i18n'

// Ariza turidagi qo'shimcha maydon (hissa, bo'lim, oy va h.k.)
function ExtraField({ field, value, onChange, departments }) {
  const set = (e) => onChange(e.target.value)
  const required = field.required !== false
  let input
  if (field.type === 'select') {
    input = (
      <select value={value} onChange={set} required={required}>
        <option value="">{t('— Tanlang —')}</option>
        {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    )
  } else if (field.type === 'department') {
    input = (
      <select value={value} onChange={set} required={required}>
        <option value="">{t("— Bo'limni tanlang —")}</option>
        {departments.map((d) => <option key={d.id} value={d.name}>{d.title || d.name}</option>)}
      </select>
    )
  } else {
    const type = { date: 'date', month: 'month', number: 'number' }[field.type] || 'text'
    input = (
      <input
        type={type} value={value} onChange={set} required={required}
        placeholder={field.placeholder || ''} step={type === 'number' ? 'any' : undefined}
      />
    )
  }
  return (
    <label className="field">
      <span>{field.label}{!required && <small className="muted"> {t('(ixtiyoriy)')}</small>}</span>
      {input}
    </label>
  )
}

// Yangi ariza va qaytarilgan arizani tuzatish uchun umumiy forma.
// Ariza turi tanlanganda shablondan hosil bo'lgan ariza matni jonli ko'rinadi.
// layout: 'side' — ko'rinish yonida (keng sahifa), 'stack' — formaning ostida.
export default function AppForm({ initial, submitLabel, onSubmit, onCancel, layout = 'side' }) {
  const { user } = useAuth()
  const [types, setTypes] = useState([])
  const [departments, setDepartments] = useState([])
  const [form, setForm] = useState({
    type: initial?.type ?? '',
    start_date: initial?.start_date ?? '',
    end_date: initial?.end_date ?? '',
    reason: initial?.reason ?? '',
    extra: initial?.extra ?? {},
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    get('/application-types/?is_active=true&page_size=200').then((d) => setTypes(d.results))
    get('/departments/?is_active=true&page_size=200').then((d) => setDepartments(d.results)).catch(() => {})
  }, [])

  const selected = types.find((x) => String(x.id) === String(form.type))
  const fields = selected?.extra_fields || []
  const needReason = selected ? usesReason(selected) : true
  const needDate = usesDate(selected)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const setExtra = (k) => (v) => setForm((prev) => ({ ...prev, extra: { ...prev.extra, [k]: v } }))

  const vals = templateValues(
    user, { ...form, end_date: selected?.has_end_date ? form.end_date : '' }, fields,
  )
  // To'ldirilmagan joylar {kalit} bo'lib ajralib turadi — xodim nima qolganini ko'radi
  const header = renderTemplate(selected?.header_template, vals, true)
  const body = capitalize(renderTemplate(selected?.body_template, vals, true))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const extra = Object.fromEntries(fields.map((f) => [f.key, form.extra[f.key] ?? '']))
      await onSubmit({
        type: form.type,
        start_date: needDate ? form.start_date : null,
        end_date: selected?.has_end_date ? form.end_date || null : null,
        reason: needReason ? form.reason : '',
        extra,
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const formEl = (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        <span>{t('Ariza turi')}</span>
        <select value={form.type} onChange={set('type')} required>
          <option value="">{t('— Tanlang —')}</option>
          {types.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        {selected?.description && <small className="hint">{selected.description}</small>}
      </label>
      {selected && (
        <>
          {needDate && (
            <div className="grid-2">
              <label className="field">
                <span>{selected.has_end_date ? t('Boshlanish sanasi') : t('Qaysi sanadan')}</span>
                <input type="date" value={form.start_date || ''} onChange={set('start_date')} required />
              </label>
              {selected.has_end_date && (
                <label className="field">
                  <span>{t('Tugash sanasi')}</span>
                  <input type="date" value={form.end_date || ''} min={form.start_date} onChange={set('end_date')} required />
                </label>
              )}
            </div>
          )}
          {fields.length > 0 && (
            <div className="grid-2">
              {fields.map((f) => (
                <ExtraField
                  key={f.key} field={f} value={form.extra[f.key] ?? ''}
                  onChange={setExtra(f.key)} departments={departments}
                />
              ))}
            </div>
          )}
          {needReason && (
            <label className="field">
              <span>{t('Sabab')}</span>
              <textarea
                value={form.reason} onChange={set('reason')} required rows={3}
                placeholder={selected.body_template ? t('Masalan: oilaviy sharoit') : t('Arizangiz matnini yozing')}
              />
              {selected.body_template && <small className="hint">{t("Sabab ariza matniga avtomatik qo'yiladi")}</small>}
            </label>
          )}
        </>
      )}
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group stretch">
        <button className="btn primary" disabled={busy || !selected}>
          {busy ? <LoaderCircle className="spin" /> : <Send />} {busy ? t('Yuborilmoqda…') : submitLabel}
        </button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>{t('Bekor qilish')}</button>}
      </div>
    </form>
  )

  const preview = (
    <div className="preview-col">
      <div className="preview-label"><Eye size={15} /> {t("Arizangiz shunday ko'rinadi")}</div>
      <Letter
        title={selected?.doc_title}
        header={header}
        body={selected ? (body || (needReason ? form.reason : '')) : ''}
        fio={vals.fio}
        date={vals.bugun}
        empty={selected ? t("Maydonlarni to'ldiring") : t('Avval ariza turini tanlang')}
      />
    </div>
  )

  if (layout === 'stack') return <div className="stack">{formEl}{selected && preview}</div>
  return (
    <div className="new-app-grid">
      <div className="card">{formEl}</div>
      {preview}
    </div>
  )
}
