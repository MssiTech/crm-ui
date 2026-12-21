import { useCallback, useEffect, useState } from 'react'
import { download, get, patch, post, qs, upload } from '../../api'
import { CheckCircle2, Download, FileSpreadsheet, Pencil, Save, Search, Upload, UserPlus, UserCog, Users as UsersIcon } from 'lucide-react'
import Modal from '../../components/Modal'
import { Avatar } from '../../components/Layout'
import { Alert, Empty, Skeletons } from '../../components/ui'
import { useAuth } from '../../auth'
import { ROLES } from '../../labels'

const EMPTY = {
  username: '', password: '', last_name: '', first_name: '', middle_name: '',
  role: 'xodim', department: '', position: '', phone: '', is_active: true,
}
// Bo'limga biriktirilishi shart bo'lgan rollar
const NEEDS_DEPT = ['xodim', 'bolim_boshligi', 'katta_hamshira']

function UserForm({ initial, departments, onSaved, onClose, me }) {
  const isNew = !initial.id
  const [f, setF] = useState({ ...EMPTY, ...initial, password: '', department: initial.department ?? '' })
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const body = { ...f, department: f.department || null }
    if (!isNew && !body.password) delete body.password
    try {
      onSaved(isNew ? await post('/users/', body) : await patch(`/users/${initial.id}/`, body))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title={isNew ? 'Yangi foydalanuvchi' : 'Foydalanuvchini tahrirlash'} icon={isNew ? UserPlus : UserCog} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <div className="grid-2">
          <label className="field"><span>Login</span><input value={f.username} onChange={set('username')} required autoComplete="off" /></label>
          <label className="field">
            <span>{isNew ? 'Parol' : 'Yangi parol (ixtiyoriy)'}</span>
            <input type="password" value={f.password} onChange={set('password')} required={isNew} autoComplete="new-password" />
          </label>
        </div>
        <div className="grid-2">
          <label className="field"><span>Familiya</span><input value={f.last_name} onChange={set('last_name')} required /></label>
          <label className="field"><span>Ism</span><input value={f.first_name} onChange={set('first_name')} required /></label>
        </div>
        <label className="field"><span>Otasining ismi</span><input value={f.middle_name} onChange={set('middle_name')} /></label>
        <div className="grid-2">
          <label className="field">
            <span>Rol</span>
            <select value={f.role} onChange={set('role')} disabled={initial.id === me.id}>
              {/* Admin rolini faqat Admin beradi; o'z rolini o'zgartirib bo'lmaydi */}
              {Object.entries(ROLES).filter(([k]) => k !== 'admin' || me.role === 'admin').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Bo'lim</span>
            <select value={f.department} onChange={set('department')} required={NEEDS_DEPT.includes(f.role)}>
              <option value="">— Yo'q —</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>
        <div className="grid-2">
          <label className="field"><span>Lavozimi</span><input value={f.position} onChange={set('position')} /></label>
          <label className="field"><span>Telefon</span><input type="tel" value={f.phone} onChange={set('phone')} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} /> Faol (tizimga kira oladi)</label>
        {error && <Alert kind="error">{error}</Alert>}
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary"><Save /> Saqlash</button>
        </div>
      </form>
    </Modal>
  )
}

const STATUS = { ok: ['on', "Qo'shiladi"], skip: ['off', "O'tkaziladi"], error: ['err', 'Xato'] }

// Natijani Excel ochadigan CSV qilib saqlash (login va parollar ro'yxati)
function saveLogins(rows, password) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [['F.I.Sh.', "Bo'lim", 'Lavozim', 'Login', 'Parol']]
    .concat(rows.map((r) => [[r.last_name, r.first_name, r.middle_name].filter(Boolean).join(' '), r.department, r.position, r.username, password]))
    .map((l) => l.map(esc).join(';'))
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'xodimlar_loginlar.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

function ExcelImport({ onClose, onDone }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const check = async (f) => {
    setFile(f); setPreview(null); setError('')
    if (!f) return
    setBusy(true)
    try { setPreview(await upload('/users/import/', { file: f })) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const save = async () => {
    setBusy(true); setError('')
    try {
      const d = await upload('/users/import/', { file, confirm: '1' })
      setDone(d); onDone()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (done) {
    const ok = done.rows.filter((r) => r.status === 'ok')
    return (
      <Modal title="Xodimlar qo'shildi" icon={CheckCircle2} onClose={onClose} width={720}>
        <div className="stack">
          <Alert kind="success">{done.created} ta xodim qo'shildi. Boshlang'ich parol hammaga bir xil: <b>{done.password}</b> — xodim kirgach Profil sahifasida o'zgartiradi.</Alert>
          {ok.length > 0 && (
            <div className="table-wrap import-table">
              <table>
                <thead><tr><th>Xodim</th><th>Bo'lim</th><th>Login</th></tr></thead>
                <tbody>{ok.map((r) => (
                  <tr key={r.row}><td>{r.last_name} {r.first_name}</td><td>{r.department || '—'}</td><td><code>{r.username}</code></td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <div className="modal-foot">
            {ok.length > 0 && <button className="btn" onClick={() => saveLogins(ok, done.password)}><Download /> Loginlarni yuklab olish</button>}
            <button className="btn primary" onClick={onClose}>Yopish</button>
          </div>
        </div>
      </Modal>
    )
  }

  const c = preview?.counts
  return (
    <Modal title="Excel'dan xodim qo'shish" icon={FileSpreadsheet} onClose={onClose} width={preview ? 860 : 560}>
      <div className="stack">
        <p className="muted small">
          Ustunlar: <b>Familiya, Ism, Otasining ismi, Bo'lim, Lavozim, Telefon, Rol</b> (yoki bitta «F.I.Sh.» ustuni).
          Login ism-familiyadan avtomatik yasaladi, parol hammaga bir xil beriladi. Kirill yozuvi lotinga o'giriladi.{' '}
          <button type="button" className="link-btn" onClick={() => download('/users/import-template/', 'xodimlar_namuna.xlsx')}>Namuna faylni yuklab olish</button>
        </p>
        <label className="photo-drop">
          <Upload size={18} /> {file ? file.name : 'Excel faylni tanlang (.xlsx)'}
          <input type="file" accept=".xlsx,.xlsm" hidden onChange={(e) => check(e.target.files[0])} />
        </label>
        {busy && !preview && <p className="muted small">Fayl tekshirilmoqda…</p>}
        {error && <Alert kind="error">{error}</Alert>}
        {preview && (
          <>
            <div className="import-sum">
              <span className="tag on">Qo'shiladi: {c.ok}</span>
              <span className="tag off">O'tkaziladi: {c.skip}</span>
              {c.error > 0 && <span className="tag err">Xato: {c.error}</span>}
              {preview.new_departments.length > 0 && <span className="tag">Yangi bo'limlar: {preview.new_departments.join(', ')}</span>}
            </div>
            <div className="table-wrap import-table">
              <table>
                <thead><tr><th>#</th><th>Xodim</th><th>Bo'lim</th><th>Lavozim</th><th>Login</th><th>Holat</th></tr></thead>
                <tbody>{preview.rows.map((r) => (
                  <tr key={r.row} className={r.status === 'ok' ? '' : 'inactive'}>
                    <td className="muted">{r.row}</td>
                    <td>{[r.last_name, r.first_name, r.middle_name].filter(Boolean).join(' ') || '—'}</td>
                    <td>{r.department || '—'}</td>
                    <td>{r.position || '—'}</td>
                    <td>{r.username ? <code>{r.username}</code> : '—'}</td>
                    <td><span className={`tag ${STATUS[r.status][0]}`}>{STATUS[r.status][1]}</span>{r.note && <small className="muted import-note">{r.note}</small>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </>
        )}
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary" disabled={!c?.ok || busy} onClick={save}><UserPlus /> {c?.ok ? `${c.ok} ta xodimni qo'shish` : "Qo'shish"}</button>
        </div>
      </div>
    </Modal>
  )
}

export default function Users() {
  const { user: me } = useAuth()
  const [data, setData] = useState(null)
  const [departments, setDepartments] = useState([])
  const [filter, setFilter] = useState({ search: '', role: '', department: '' })
  const [editing, setEditing] = useState(null)
  const [importing, setImporting] = useState(false)

  const load = useCallback(() => {
    get(`/users/${qs({ ...filter, page_size: 200 })}`).then((d) => setData(d.results))
  }, [filter])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])
  useEffect(() => { get('/departments/?page_size=200').then((d) => setDepartments(d.results)) }, [])

  const setF = (k) => (e) => setFilter({ ...filter, [k]: e.target.value })

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Foydalanuvchilar</h1>
          <div className="sub">Tizimga kira oladigan xodimlar{data ? ` · ${data.length} ta` : ''}</div>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => setImporting(true)}><FileSpreadsheet /> Excel'dan qo'shish</button>
          <button className="btn primary" onClick={() => setEditing({})}><UserPlus /> Qo'shish</button>
        </div>
      </div>
      <div className="filters">
        <div className="input-wrap">
          <Search />
          <input placeholder="Qidirish: ism, login, telefon" value={filter.search} onChange={setF('search')} />
        </div>
        <select value={filter.role} onChange={setF('role')}>
          <option value="">Barcha rollar</option>
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={filter.department} onChange={setF('department')}>
          <option value="">Barcha bo'limlar</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      {!data ? <Skeletons n={4} /> : !data.length ? (
        <div className="card"><Empty icon={UsersIcon} title="Foydalanuvchi topilmadi">Qidiruv yoki filtrni o'zgartirib ko'ring</Empty></div>
      ) : (
        <div className="card flush table-wrap">
          <table className="responsive">
            <thead><tr><th>Xodim</th><th>Rol</th><th>Bo'lim</th><th>Lavozim</th><th>Holati</th><th>Telegram</th><th /></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id} className={u.is_active ? '' : 'inactive'}>
                  <td className="primary-cell">
                    <div className="user-cell">
                      <Avatar user={u} />
                      <div><b>{u.full_name || '—'}</b><small>@{u.username}</small></div>
                    </div>
                  </td>
                  <td data-label="Rol"><span className="tag">{u.role_display}</span></td>
                  <td data-label="Bo'lim">{u.department_name || '—'}</td>
                  <td data-label="Lavozim">{u.position || '—'}</td>
                  <td data-label="Holati"><span className={`tag ${u.is_active ? 'on' : 'off'}`}>{u.is_active ? 'Faol' : 'Nofaol'}</span></td>
                  <td data-label="Telegram"><span className={`tag ${u.telegram_linked ? 'on' : 'off'}`}>{u.telegram_linked ? 'Ulangan' : "Yo'q"}</span></td>
                  <td className="actions">
                    {u.role === 'admin' && me.role !== 'admin'
                      ? <span className="muted small">Faqat Admin</span>
                      : <button className="btn sm" onClick={() => setEditing(u)}><Pencil /> Tahrirlash</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {importing && <ExcelImport onClose={() => setImporting(false)} onDone={load} />}
      {editing && (
        <UserForm
          initial={editing}
          me={me}
          departments={departments}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }}
        />
      )}
    </>
  )
}
