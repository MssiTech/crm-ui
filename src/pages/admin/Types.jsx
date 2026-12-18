import { useCallback, useEffect, useRef, useState } from 'react'
import { Eye, FolderOpen, Pencil, Plus, Save, Tags, Trash2 } from 'lucide-react'
import { get, patch, post } from '../../api'
import Letter from '../../components/Letter'
import Modal from '../../components/Modal'
import { Alert, Empty, Skeletons } from '../../components/ui'
import { renderTemplate, templateValues, usesDate } from '../../templating'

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
      <span>Qo'shimcha maydonlar</span>
      <small className="hint">
        Xodim to'ldiradigan maydonlar. Matnga <code>{'{kalit}'}</code> bilan qo'yiladi (pastdagi tugmalar).
      </small>
      <div className="xf-list">
        {fields.map((f, i) => (
          <div className="xf-row" key={i}>
            <input
              className="xf-label" placeholder="Nomi (masalan: Yangi bo'lim)" value={f.label} required
              onChange={(e) => update(i, {
                label: e.target.value,
                // kalit faqat yangi maydonda nomdan avtomatik olinadi; shablondagi mavjud kalit o'zgarmaydi
                ...((!f.key || f.key === toKey(f.label)) && !initialKeys.has(f.key) && { key: toKey(e.target.value) }),
              })}
            />
            <input
              className="mono xf-key" placeholder="kalit" value={f.key} required pattern="[a-z][a-z0-9_]*" title="Kichik lotin harflari, raqam va _"
              onChange={(e) => update(i, { key: e.target.value })}
            />
            <select className="xf-type" value={f.type} onChange={(e) => update(i, { type: e.target.value })}>
              {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <label className="check xf-req">
              <input type="checkbox" checked={f.required !== false} onChange={(e) => update(i, { required: e.target.checked })} /> Majburiy
            </label>
            <button type="button" className="btn sm ghost xf-del" title="O'chirish" onClick={() => onChange(fields.filter((_, j) => j !== i))}>
              <Trash2 />
            </button>
            {f.type === 'select' && (
              <input
                className="xf-wide" placeholder="Variantlar nuqta-vergul (;) bilan: 0,5; 1,0" required
                value={(f.options || []).join('; ')}
                onChange={(e) => update(i, { options: e.target.value.split(';').map((s) => s.trim()).filter(Boolean) })}
              />
            )}
            {['text', 'number'].includes(f.type) && (
              <input
                className="xf-wide" placeholder="Maydon ichidagi maslahat (ixtiyoriy), masalan: Masalan: Toshkent"
                value={f.placeholder || ''} onChange={(e) => update(i, { placeholder: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <div><button type="button" className="btn sm" onClick={add}><Plus /> Maydon qo'shish</button></div>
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
      <span>{label}</span>
      <textarea ref={ref} className="mono" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <small className="hint">{hint}</small>}
      <div className="chips">
        {placeholders.map((p) => (
          <button type="button" key={p.key} className="chip" title={p.label} onClick={() => insert(p.key)}>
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
    <Modal title={f.id ? 'Ariza turini tahrirlash' : 'Yangi ariza turi'} icon={Tags} onClose={onClose} width={1080}>
      <form onSubmit={submit} className="tpl-grid">
        <div className="stack">
          <label className="field">
            <span>Nomi</span>
            <input value={f.name} onChange={(e) => set('name')(e.target.value)} required placeholder="Masalan: Mehnat ta'tili" />
          </label>
          <label className="field">
            <span>Hujjat nomi (o'rtadagi sarlavha)</span>
            <input list="doc-titles" value={f.doc_title} onChange={(e) => set('doc_title')(e.target.value.toUpperCase())} required />
            <datalist id="doc-titles">{DOC_TITLES.map((t) => <option key={t} value={t} />)}</datalist>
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
            <span>Izoh (ixtiyoriy)</span>
            <input value={f.description} onChange={(e) => set('description')(e.target.value)} placeholder="Xodimga ko'rinadigan qisqa izoh" />
          </label>
          <label className="check">
            <input type="checkbox" checked={f.has_end_date} onChange={(e) => set('has_end_date')(e.target.checked)} />
            Tugash sanasi kerak (masalan, ta'til)
          </label>
          <label className="check">
            <input type="checkbox" checked={!!f.needs_work_period} onChange={(e) => set('needs_work_period')(e.target.checked)} />
            Kadr ish davrini kiritadi (ta'tillar uchun). Matnga <code>{'{ish_davri}'}</code> bilan qo'yiladi
          </label>
          <label className="check">
            <input type="checkbox" checked={f.is_active} onChange={(e) => set('is_active')(e.target.checked)} /> Faol
          </label>
          {error && <Alert kind="error">{error}</Alert>}
          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose}>Bekor qilish</button>
            <button className="btn primary"><Save /> Saqlash</button>
          </div>
        </div>
        <div>
          <div className="preview-label"><Eye size={15} /> Namunaviy ko'rinish</div>
          <Letter
            title={f.doc_title}
            header={renderTemplate(f.header_template, vals)}
            body={renderTemplate(f.body_template, vals)}
            fio={vals.fio}
            date={vals.bugun}
            empty="Ariza matnini kiriting"
          />
          <p className="muted small" style={{ marginTop: 10 }}>
            Namuna uchun: {SAMPLE_USER.full_name}, {SAMPLE_USER.department_name} bo'limi, {SAMPLE_USER.position}.
            Haqiqiy arizada xodimning o'z ma'lumotlari qo'yiladi.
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
          <h1>Ariza turlari</h1>
          <div className="sub">Ariza, xabarnoma va bildirishnoma shablonlari{items ? ` · ${items.length} ta` : ''}</div>
        </div>
        <button className="btn primary" onClick={() => setEditing({})}><Plus /> Qo'shish</button>
      </div>
      {!items ? <Skeletons n={2} /> : !items.length ? (
        <div className="card"><Empty icon={FolderOpen} title="Hali ariza turi yo'q">"Qo'shish" tugmasini bosing</Empty></div>
      ) : (
        <div className="card flush table-wrap">
          <table className="responsive">
            <thead><tr><th>Nomi</th><th>Matni</th><th>Sanalar</th><th>Holati</th><th /></tr></thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id} className={t.is_active ? '' : 'inactive'}>
                  <td className="primary-cell">
                    <b>{t.name}</b>
                    {t.doc_title && t.doc_title !== 'ARIZA' && <div><span className="tag">{t.doc_title}</span></div>}
                  </td>
                  <td data-label="Matn" style={{ maxWidth: 480 }}>
                    {t.body_template
                      ? <span className="muted small">{t.body_template.length > 110 ? t.body_template.slice(0, 110) + '…' : t.body_template}</span>
                      : <span className="tag off">Shablon yo'q</span>}
                  </td>
                  <td data-label="Sanalar">{t.has_end_date ? 'Boshlanish — tugash' : usesDate(t) ? 'Bitta sana' : 'Sanasiz'}</td>
                  <td data-label="Holati"><span className={`tag ${t.is_active ? 'on' : 'off'}`}>{t.is_active ? 'Faol' : 'Nofaol'}</span></td>
                  <td className="actions"><button className="btn sm" onClick={() => setEditing(t)}><Pencil /> Tahrirlash</button></td>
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
