import { useCallback, useEffect, useState } from 'react'
import { FolderOpen, Pencil, Plus, Save } from 'lucide-react'
import { get, patch, post } from '../../api'
import Modal from '../../components/Modal'
import { Alert, Empty, Skeletons } from '../../components/ui'
import { t } from '../../i18n'

/**
 * Bo'limlar va ariza turlari uchun umumiy ro'yxat + forma.
 * fields: [{ key, label, type: 'text' | 'textarea' | 'checkbox', required, hint }]
 * columns: [{ key, label, render?, primary? }]
 */
export default function SimpleCrud({ title, subtitle, icon, endpoint, fields, columns, defaults }) {
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => get(`${endpoint}?page_size=200`).then((d) => setItems(d.results)), [endpoint])
  useEffect(() => { load() }, [load])

  const save = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (editing.id) await patch(`${endpoint}${editing.id}/`, editing)
      else await post(endpoint, editing)
      setEditing(null)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const set = (k, type) => (e) => setEditing({ ...editing, [k]: type === 'checkbox' ? e.target.checked : e.target.value })
  const openEdit = (it) => { setError(''); setEditing(it) }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t(title)}</h1>
          <div className="sub">{t(subtitle)}{items ? ` · ${t('{n} ta', { n: items.length })}` : ''}</div>
        </div>
        <button className="btn primary" onClick={() => openEdit({ ...defaults })}><Plus /> {t("Qo'shish")}</button>
      </div>
      {!items ? <Skeletons n={2} /> : !items.length ? (
        <div className="card"><Empty icon={FolderOpen} title={t("Hali hech narsa qo'shilmagan")}>{t("«Qo'shish» tugmasini bosing")}</Empty></div>
      ) : (
        <div className="card flush table-wrap">
          <table className="responsive">
            <thead><tr>{columns.map((c) => <th key={c.key}>{t(c.label)}</th>)}<th /></tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className={it.is_active === false ? 'inactive' : ''}>
                  {columns.map((c) => (
                    <td key={c.key} data-label={t(c.label)} className={c.primary ? 'primary-cell' : ''}>
                      {c.render ? c.render(it) : it[c.key]}
                    </td>
                  ))}
                  <td className="actions">
                    <button className="btn sm" onClick={() => openEdit(it)}><Pencil /> {t('Tahrirlash')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal title={editing.id ? t('Tahrirlash') : t("Qo'shish")} icon={icon} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={save}>
            {fields.map((f) =>
              f.type === 'checkbox' ? (
                <label key={f.key} className="check">
                  <input type="checkbox" checked={!!editing[f.key]} onChange={set(f.key, 'checkbox')} /> {t(f.label)}
                </label>
              ) : (
                <label key={f.key} className="field">
                  <span>{t(f.label)}</span>
                  {f.type === 'textarea'
                    ? <textarea value={editing[f.key] || ''} onChange={set(f.key)} />
                    : <input value={editing[f.key] || ''} onChange={set(f.key)} required={f.required} />}
                  {f.hint && <small className="hint">{t(f.hint)}</small>}
                </label>
              ),
            )}
            {error && <Alert kind="error">{error}</Alert>}
            <div className="modal-foot">
              <button type="button" className="btn" onClick={() => setEditing(null)}>{t('Bekor qilish')}</button>
              <button className="btn primary"><Save /> {t('Saqlash')}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
