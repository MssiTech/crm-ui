import { useCallback, useEffect, useRef, useState } from 'react'
import { Eye, FolderOpen, Pencil, Plus, Save, Tags, Trash2 } from 'lucide-react'
import { get, patch, post } from '../../api'
import Letter from '../../components/Letter'
import Modal from '../../components/Modal'
import { Alert, Empty, Skeletons } from '../../components/ui'
import { renderTemplate, templateValues, usesDate } from '../../templating'
import { t } from '../../i18n'

const EMPTY = {
  name: '', description: '', doc_title: 'ARIZA', has_end_date: false, is_active: true,
  header_template: "Buxoro viloyat ko'p tarmoqli\ntibbiyot markazi bosh vrachi\nA.S.Bahronovga\n{bolim} bo'limi\n{lavozim}\n{fio}\ntomonidan",
  body_template: "Ushbuni yozib ma'lum qilamanki, ",
  extra_fields: [],
}

const DOC_TITLES = ['ARIZA', 'XABARNOMA', 'BILDIRISHNOMA', 'TUSHUNTIRISH XATI']

// Oldindan ko'rish uchun namunaviy xodim va sanalar
const SAMPLE_USER = { full_name: 'Aliyev Jasur Karimovich', position: 'shifokor', department_name: 'Jarrohlik' }
const SAMPLE_DATA = { start_date: '2027-01-10', end_date: '2027-01-24', reason: 'oilaviy sharoit' }

// Qo'shimcha maydon uchun namunaviy qiymat (oldindan ko'rishda)
function sampleValue(f) {
  if (f.type === 'select') return f.options?.[0] || ''
  if (f.type === 'department') return 'Terapiya'
  if (f.type === 'date') return '2027-01-05'
  if (f.type === 'month') return '2027-04'
  if (f.type === 'number') return '1'
  return f.placeholder?.replace(/^Masalan:\s*/, '') || f.label
}

// Lotin harflaridan kalit: "Yangi bo'lim" -> "yangi_bolim"
function toKey(label) {
  return label.toLowerCase().replace(/[ʻʼ'’`]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, 'f_$1').slice(0, 40)
}

// Xodim to'ldiradigan qo'shimcha maydonlar (hissa, bo'lim, buyruq raqami...)
function FieldsEditor({ fields, types, onChange }) {
  const [initialKeys] = useState(() => new Set(fields.map((f) => f.key).filter(Boolean)))
  const update = (i, patchObj) => onChange(fields.map((f, j) => (j === i ? { ...f, ...patchObj } : f)))
  const add = () => onChange([...fields, { key: '', label: '', type: 'text', required: true }])
  return (
    <div className="field">
      <span>{t("Qo'shimcha maydonlar")}</span>
      <small className="hint">
        {t("Xodim to'ldiradigan maydonlar. Matnga {code} bilan qo'yiladi (pastdagi tugmalar).", { code: '{kalit}' })}
      </small>
      <div className="xf-list">
        {fields.map((f, i) => (
          <div className="xf-row" key={i}>
            <input
              className="xf-label" placeholder={t("Nomi (masalan: Yangi bo'lim)")} value={f.label} required
              onChange={(e) => update(i, {
                label: e.target.value,
                // kalit faqat yangi maydonda nomdan avtomatik olinadi; shablondagi mavjud kalit o'zgarmaydi
                ...((!f.key || f.key === toKey(f.label)) && !initialKeys.has(f.key) && { key: toKey(e.target.value) }),
              })}
            />
            <input
              className="mono xf-key" placeholder={t('kalit')} value={f.key} required pattern="[a-z][a-z0-9_]*" title={t('Kichik lotin harflari, raqam va _')}
              onChange={(e) => update(i, { key: e.target.value })}
            />
            <select className="xf-type" value={f.type} onChange={(e) => update(i, { type: e.target.value })}>
              {types.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
            </select>
            <label className="check xf-req">
              <input type="checkbox" checked={f.required !== false} onChange={(e) => update(i, { required: e.target.checked })} /> {t('Majburiy')}
            </label>
            <button type="button" className="btn sm ghost xf-del" title={t("O'chirish")} onClick={() => onChange(fields.filter((_, j) => j !== i))}>
              <Trash2 />
            </button>
            {f.type === 'select' && (
              <input
                className="xf-wide" placeholder={t('Variantlar nuqta-vergul (;) bilan: 0,5; 1,0')} required
                value={(f.options || []).join('; ')}
                onChange={(e) => update(i, { options: e.target.value.split(';').map((s) => s.trim()).filter(Boolean) })}
              />
            )}
            {['text', 'number'].includes(f.type) && (
              <input
                className="xf-wide" placeholder={t('Maydon ichidagi maslahat (ixtiyoriy), masalan: Masalan: Toshkent')}
                value={f.placeholder || ''} onChange={(e) => update(i, { placeholder: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <div><button type="button" className="btn sm" onClick={add}><Plus /> {t("Maydon qo'shish")}</button></div>
    </div>
  )
}

// Kursor turgan joyga o'rinbosar qo'shadigan shablon maydoni
function TemplateField({ label, hint, value, onChange, placeholders, rows = 4 }) {
  const ref = useRef(null)
  const insert = (key) => {
    const el = ref.current
    const token = `{${key}}`
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    const next = value.slice(0, start) + token + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(start + token.length, start + token.length)
    })
  }
  return (
    <div className="field">
      <span>{t(label)}</span>
      <textarea ref={ref} className="mono" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <small className="hint">{t(hint)}</small>}
      <div className="chips">
        {placeholders.map((p) => (
          <button type="button" key={p.key} className="chip" title={t(p.label)} onClick={() => insert(p.key)}>
            + <code>{`{${p.key}}`}</code>
          </button>
        ))}
      </div>
    </div>
  )
}

function TypeForm({ initial, placeholders, fieldTypes, onSaved, onClose }) {
  const [f, setF] = useState({ ...EMPTY, ...initial })
  const [error, setError] = useState('')
  const set = (k) => (v) => setF((prev) => ({ ...prev, [k]: v }))

  const fields = (f.extra_fields || []).filter((x) => x.key)
  const extra = Object.fromEntries(fields.map((x) => [x.key, sampleValue(x)]))
  const vals = templateValues(
    SAMPLE_USER, { ...SAMPLE_DATA, end_date: f.has_end_date ? SAMPLE_DATA.end_date : '', extra }, fields,
  )
  const allPlaceholders = [...placeholders, ...fields.map((x) => ({ key: x.key, label: x.label }))]

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const body = f
    try {
      onSaved(f.id ? await patch(`/application-types/${f.id}/`, body) : await post('/application-types/', body))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title={f.id ? t('Ariza turini tahrirlash') : t('Yangi ariza turi')} icon={Tags} onClose={onClose} width={1080}>
      <form onSubmit={submit} className="tpl-grid">
        <div className="stack">
          <label className="field">
            <span>{t('Nomi')}</span>
            <input value={f.name} onChange={(e) => set('name')(e.target.value)} required placeholder={t("Masalan: Mehnat ta'tili")} />
          </label>
          <label className="field">
            <span>{t("Hujjat nomi (o'rtadagi sarlavha)")}</span>
            <input list="doc-titles" value={f.doc_title} onChange={(e) => set('doc_title')(e.target.value.toUpperCase())} required />
            <datalist id="doc-titles">{DOC_TITLES.map((d) => <option key={d} value={d} />)}</datalist>
          </label>
          <TemplateField
            label="Kimga / kimdan (yuqori o'ng qism)"
            hint="Har bir qator alohida qatorda chiqadi"
            value={f.header_template} onChange={set('header_template')} placeholders={placeholders}
          />
          <FieldsEditor fields={f.extra_fields || []} types={fieldTypes} onChange={set('extra_fields')} />
          <TemplateField
            label="Ariza matni"
            hint="{sana_matn}dan → «2026 yil 01 yanvardan». Matnda {sabab} bo'lsa, xodimdan sabab so'raladi; {sana...} bo'lmasa, sana so'ralmaydi"
            value={f.body_template} onChange={set('body_template')} placeholders={allPlaceholders} rows={6}
          />
          <label className="field">
            <span>{t('Izoh (ixtiyoriy)')}</span>
            <input value={f.description} onChange={(e) => set('description')(e.target.value)} placeholder={t("Xodimga ko'rinadigan qisqa izoh")} />
          </label>
          <label className="check">
            <input type="checkbox" checked={f.has_end_date} onChange={(e) => set('has_end_date')(e.target.checked)} />
            {t("Tugash sanasi kerak (masalan, ta'til)")}
          </label>
          <label className="check">
            <input type="checkbox" checked={!!f.needs_work_period} onChange={(e) => set('needs_work_period')(e.target.checked)} />
            {t("Kadr ish davrini kiritadi (ta'tillar uchun). Matnga {code} bilan qo'yiladi", { code: '{ish_davri}' })}
          </label>
          <label className="check">
            <input type="checkbox" checked={f.is_active} onChange={(e) => set('is_active')(e.target.checked)} /> {t('Faol')}
          </label>
          {error && <Alert kind="error">{error}</Alert>}
          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
            <button className="btn primary"><Save /> {t('Saqlash')}</button>
          </div>
        </div>
        <div>
          <div className="preview-label"><Eye size={15} /> {t("Namunaviy ko'rinish")}</div>
          <Letter
            title={f.doc_title}
            header={renderTemplate(f.header_template, vals)}
            body={renderTemplate(f.body_template, vals)}
            fio={vals.fio}
            date={vals.bugun}
            empty={t('Ariza matnini kiriting')}
          />
          <p className="muted small" style={{ marginTop: 10 }}>
            {t("Namuna uchun: {name}, {dept} bo'limi, {pos}. Haqiqiy arizada xodimning o'z ma'lumotlari qo'yiladi.", { name: SAMPLE_USER.full_name, dept: SAMPLE_USER.department_name, pos: SAMPLE_USER.position })}
          </p>
        </div>
      </form>
    </Modal>
  )
}

export default function Types() {
  const [items, setItems] = useState(null)
  const [placeholders, setPlaceholders] = useState([])
  const [fieldTypes, setFieldTypes] = useState([])
  const [editing, setEditing] = useState(null)

  const load = useCallback(() => get('/application-types/?page_size=200').then((d) => setItems(d.results)), [])
  useEffect(() => {
    load()
    get('/application-types/placeholders/').then(setPlaceholders)
    get('/application-types/field-types/').then(setFieldTypes)
  }, [load])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Ariza turlari')}</h1>
          <div className="sub">{t('Ariza, xabarnoma va bildirishnoma shablonlari')}{items ? ` · ${t('{n} ta', { n: items.length })}` : ''}</div>
        </div>
        <button className="btn primary" onClick={() => setEditing({})}><Plus /> {t("Qo'shish")}</button>
      </div>
      {!items ? <Skeletons n={2} /> : !items.length ? (
        <div className="card"><Empty icon={FolderOpen} title={t("Hali ariza turi yo'q")}>{t("«Qo'shish» tugmasini bosing")}</Empty></div>
      ) : (
        <div className="card flush table-wrap">
          <table className="responsive">
            <thead><tr><th>{t('Nomi')}</th><th>{t('Matni')}</th><th>{t('Sanalar')}</th><th>{t('Holati')}</th><th /></tr></thead>
            <tbody>
              {items.map((ty) => (
                <tr key={ty.id} className={ty.is_active ? '' : 'inactive'}>
                  <td className="primary-cell">
                    <b>{ty.name}</b>
                    {ty.doc_title && ty.doc_title !== 'ARIZA' && <div><span className="tag">{ty.doc_title}</span></div>}
                  </td>
                  <td data-label={t('Matn')} style={{ maxWidth: 480 }}>
                    {ty.body_template
                      ? <span className="muted small">{ty.body_template.length > 110 ? ty.body_template.slice(0, 110) + '…' : ty.body_template}</span>
                      : <span className="tag off">{t("Shablon yo'q")}</span>}
                  </td>
                  <td data-label={t('Sanalar')}>{ty.has_end_date ? t('Boshlanish — tugash') : usesDate(ty) ? t('Bitta sana') : t('Sanasiz')}</td>
                  <td data-label={t('Holati')}><span className={`tag ${ty.is_active ? 'on' : 'off'}`}>{ty.is_active ? t('Faol') : t('Nofaol')}</span></td>
                  <td className="actions"><button className="btn sm" onClick={() => setEditing(ty)}><Pencil /> {t('Tahrirlash')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <TypeForm
          initial={editing}
          placeholders={placeholders}
          fieldTypes={fieldTypes}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }}
        />
      )}
    </>
  )
}
