// Fayldan topshiriqlar: fayl o'qiladi (jadval yoki AI) -> rahbar ko'rib tasdiqlaydi -> asosiy mas'ullarga va
// hamkor ijrochilarga yuboriladi (hamkorlar ijroda «Hamkor ijrochi» belgisi bilan ko'rinadi).
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  CalendarClock, Check, ChevronDown, ChevronLeft, FileText, FileUp, LoaderCircle, Search, Send, Sparkles, TriangleAlert,
  UserCheck, Users, X,
} from 'lucide-react'
import { get, qs, upload } from '../api'
import { useAuth } from '../auth'
import { Alert } from '../components/ui'
import { PRIORITIES } from '../labels'

const nowLocal = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function rowProblem(r) {
  if (!r.title.trim()) return 'Sarlavha bo\'sh'
  if (!r.deadline) return 'Muddat kiritilmagan'
  if (r.deadline <= nowLocal()) return "Muddat o'tib bo'lgan — yangi muddat qo'ying"
  if (!r.assignees.length) return "Asosiy mas'ul tanlanmagan"
  return ''
}

// Avtomatik yuborishga tayyor: mas'ul aniq topilgan (shubhali ism yo'q) va muddat to'g'ri
// Guruhlar («bo'lim mudirlari») aniq odam emas — ular avtomatik yuborishni to'xtatmaydi
const resolved = (p) => p.user || p.skip || p.group
const isCertain = (r) => r.include && !rowProblem(r) && r.people.every((p) => p.user || p.skip)
  && (r.co_people || []).every(resolved)

function PeopleField({ icon: Icon, label, from, people, list, onChange, exclude, optional }) {
  const ids = list.map((a) => a.id)
  const add = (u) => !ids.includes(u.id) && onChange([...list, u])
  const unresolved = people.filter((p) => !p.user && !p.skip && !p.group)
  return (
    <div className="field">
      <span><Icon size={14} /> {label}</span>
      {from && <div className="imp-from muted small">Faylda: {from}</div>}
      {unresolved.map((p, i) => {
        const cands = p.candidates.filter((c) => !ids.includes(c.id) && !exclude.includes(c.id))
        if (!cands.length && (optional || list.length)) return (
          <span key={i} className="pill amber"><TriangleAlert /> {p.name}: {p.note}</span>
        )
        return (
          <div key={i} className="imp-ask">
            <span className="pill amber"><TriangleAlert /> {p.name}: {p.note}</span>
            {cands.map((c) => (
              <button type="button" key={c.id} className="btn soft sm" onClick={() => add(c)}>
                {c.full_name}{c.position ? ` · ${c.position}` : ''}
              </button>
            ))}
          </div>
        )
      })}
      {people.filter((p) => p.guess && p.user && ids.includes(p.user.id)).map((p, i) => (
        <span key={`g${i}`} className="pill amber" title={p.note}>
          <TriangleAlert /> Faylda «{p.name}» → {p.user.full_name}: taxminan tanlandi, tekshiring
        </span>
      ))}
      {people.filter((p) => p.skip || p.group).map((p, i) => (
        <span key={i} className="pill gray">{p.name}: {p.note}</span>
      ))}
      {list.length > 0 && (
        <div className="picked">
          {list.map((u) => (
            <span key={u.id} className="picked-chip">{u.full_name || u.username}{u.position ? ` · ${u.position}` : ''}
              <button type="button" aria-label="Olib tashlash" onClick={() => onChange(list.filter((a) => a.id !== u.id))}><X /></button>
            </span>
          ))}
        </div>
      )}
      <PersonSearch onPick={add} exclude={[...ids, ...exclude]} />
    </div>
  )
}

function PersonSearch({ onPick, exclude }) {
  const [q, setQ] = useState('')
  const [found, setFound] = useState([])
  useEffect(() => {
    if (q.trim().length < 2) return setFound([])
    const t = setTimeout(() => get(`/staff/${qs({ search: q.trim() })}`).then(setFound).catch(() => {}), 300)
    return () => clearTimeout(t)
  }, [q])
  const list = found.filter((u) => !exclude.includes(u.id))
  return (
    <div className="search-pop">
      <div className="input-wrap"><Search /><input placeholder="Xodimni qidirish…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.length > 0 && (
        <div className="search-results card">
          {list.map((u) => (
            <button type="button" key={u.id} className="person" onClick={() => { onPick(u); setQ(''); setFound([]) }}>
              <span className="p-info">
                <b>{u.full_name || u.username}</b>
                <small>{u.position || u.role_display}{u.department_name ? ` · ${u.department_name}` : ''}</small>
              </span>
            </button>
          ))}
        </div>
      )}
      {q.trim().length >= 2 && !list.length && <div className="muted small" style={{ padding: '6px 2px' }}>Topilmadi</div>}
    </div>
  )
}

function Row({ r, onChange, error }) {
  const [open, setOpen] = useState(false)
  const problem = r.include ? rowProblem(r) : ''
  const set = (k, v) => onChange({ ...r, [k]: v })
  const ids = r.assignees.map((a) => a.id)
  const coIds = r.co_assignees.map((a) => a.id)

  return (
    <div className={`card imp-row ${r.include ? '' : 'off'} ${problem || error ? 'bad' : ''}`}>
      <div className="imp-top">
        <label className="imp-check">
          <input type="checkbox" checked={r.include} onChange={(e) => set('include', e.target.checked)} />
          <span className="p-check"><Check /></span>
          <span className="imp-no">{r.no}</span>
        </label>
        <input className="imp-title" value={r.title} onChange={(e) => set('title', e.target.value)} maxLength={300} disabled={!r.include} />
      </div>

      {r.include && (
        <div className="imp-body">
          <div className="imp-grid">
            <div className="stack" style={{ gap: 14 }}>
              <PeopleField icon={UserCheck} label="Asosiy mas'ul" from={r.responsible_text} people={r.people}
                list={r.assignees} onChange={(v) => set('assignees', v)} exclude={coIds} />
              <PeopleField icon={Users} label="Hamkor ijrochilar" from={r.co_text} people={r.co_people || []}
                list={r.co_assignees} onChange={(v) => set('co_assignees', v)} exclude={ids} optional />
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <label className="field">
                <span><CalendarClock size={14} /> Muddat</span>
                <input type="datetime-local" value={r.deadline} onChange={(e) => set('deadline', e.target.value)} />
              </label>
              <label className="field">
                <span>Muhimlik</span>
                <select value={r.priority} onChange={(e) => set('priority', e.target.value)}>
                  {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </label>
            </div>
          </div>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(!open)}>
            <ChevronDown style={{ transform: open ? 'rotate(180deg)' : 'none' }} /> Topshiriq matni
          </button>
          {open
            ? <textarea rows={6} value={r.description} onChange={(e) => set('description', e.target.value)} />
            : <div className="imp-desc muted small">{r.description}</div>}
          {(problem || error) && <div className="text-danger small"><TriangleAlert size={14} style={{ verticalAlign: -2 }} /> {problem || error}</div>}
        </div>
      )}
    </div>
  )
}

const toItem = (r) => ({
  title: r.title.trim(), description: r.description, priority: r.priority,
  deadline: new Date(r.deadline).toISOString(), assignees: r.assignees.map((a) => a.id),
  co_assignees: r.co_assignees.map((a) => a.id),
})

const errText = (e) => (e ? Object.values(e).flat().join(' ') : '')

export default function ImportTasks() {
  const { user } = useAuth()
  const nav = useNavigate()
  const fileRef = useRef()
  const [file, setFile] = useState(null)
  const [latin, setLatin] = useState(true)
  const [attach, setAttach] = useState(true)
  const [rows, setRows] = useState(null)
  const [rowErrors, setRowErrors] = useState({})
  const [bulkDl, setBulkDl] = useState('')
  const [cfg, setCfg] = useState({ ai: false, ai_extensions: [] })
  const [useAi, setUseAi] = useState(false)
  const [autoSend, setAutoSend] = useState(true)
  const [sent, setSent] = useState(0)

  useEffect(() => {
    get('/tasks/import-config/').then((c) => { setCfg(c); setUseAi(c.ai) }).catch(() => {})
  }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!user.can_assign_tasks) return <Navigate to="/topshiriqlar" replace />

  const read = async () => {
    if (!file) return setError('Faylni tanlang.')
    setBusy(true)
    setError('')
    let parsed = null
    try {
      const d = await upload('/tasks/import-preview/', { file, latin: latin ? '1' : '0', mode: useAi ? 'ai' : 'table' })
      parsed = d.items.map((it) => {
        const assignees = it.people.filter((p) => p.user).map((p) => p.user)
        const mainIds = new Set(assignees.map((u) => u.id))
        const co_assignees = []
        ;(it.co_people || []).forEach((p) => {
          if (p.user && !mainIds.has(p.user.id) && !co_assignees.some((u) => u.id === p.user.id)) co_assignees.push(p.user)
        })
        const co_text = (it.co_people || []).map((p) => (p.position ? `${p.name} (${p.position})` : p.name)).join(', ')
        const onlySelf = !assignees.length && it.people.length > 0 && it.people.every((p) => p.skip)
        return {
          ...it,
          deadline: it.deadline ? `${it.deadline}T${it.deadline_time || '18:00'}` : '',
          priority: 'oddiy',
          assignees,
          co_assignees,
          co_text,
          include: !onlySelf,
        }
      })
      setRowErrors({})
      setSent(0)
      // AI rejimi: aniq topilganlari darhol yuboriladi, shubhalilari Bosh vrachga ko'rsatiladi
      const ready = useAi && autoSend ? parsed.filter(isCertain) : []
      if (ready.length) {
        await upload('/tasks/import/', { items: JSON.stringify(ready.map(toItem)), file: attach ? file : undefined })
        const rest = parsed.filter((r) => !ready.includes(r))
        if (!rest.some((r) => r.include)) return nav('/topshiriqlar?box=given', { replace: true })
        setSent(ready.length)
        setRows(rest)
      } else {
        setRows(parsed)
      }
    } catch (e) {
      if (parsed) setRows(parsed) // avtomatik yuborish o'tmadi — qo'lda tekshirish uchun ko'rsatamiz
      setError(e.message)
    }
    setBusy(false)
  }

  const chosen = rows ? rows.filter((r) => r.include) : []
  const needDl = (r) => r.include && (!r.deadline || r.deadline <= nowLocal())
  const missingDl = rows ? rows.filter(needDl).length : 0
  const applyBulk = () => {
    if (!bulkDl || bulkDl <= nowLocal()) return setError("Kelajakdagi muddatni tanlang.")
    setRows(rows.map((r) => (needDl(r) ? { ...r, deadline: bulkDl } : r)))
    setError('')
  }
  const bad = chosen.filter((r) => rowProblem(r)).length

  const send = async () => {
    if (!chosen.length) return setError('Kamida bitta topshiriqni belgilang.')
    if (bad) return setError(`${bad} ta topshiriqda kamchilik bor — qizil bilan belgilangan.`)
    setBusy(true)
    setError('')
    setRowErrors({})
    try {
      const items = chosen.map(toItem)
      await upload('/tasks/import/', { items: JSON.stringify(items), file: attach ? file : undefined })
      nav('/topshiriqlar?box=given', { replace: true })
    } catch (e) {
      const errs = e.data?.errors
      if (errs) {
        const byNo = {}
        Object.entries(errs).forEach(([i, v]) => { byNo[chosen[+i].no] = errText(v) })
        setRowErrors(byNo)
      }
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/topshiriqlar/yangi" className="back-link"><ChevronLeft /> Topshiriq berish</Link>
      <div className="page-head">
        <div>
          <h1>Fayldan topshiriqlar</h1>
          <div className="sub">Buyruq yoki ijro rejasidan topshiriqlar olinadi — asosiy mas'ul va hamkor ijrochilarga yuboriladi</div>
        </div>
      </div>

      {!rows ? (
        <div className="card stack imp-upload">
          {cfg.ai && (
            <div className="segmented imp-mode">
              <button type="button" className={useAi ? 'on' : ''} onClick={() => { setUseAi(true); setError('') }}><Sparkles size={15} /> AI bilan o'qish</button>
              <button type="button" className={!useAi ? 'on' : ''} onClick={() => { setUseAi(false); setError('') }}><FileText size={15} /> Jadvalli Word</button>
            </div>
          )}
          <input ref={fileRef} type="file" hidden accept={useAi ? cfg.ai_extensions.join(',') : '.docx'}
            onChange={(e) => { setFile(e.target.files?.[0] || null); setError(''); e.target.value = '' }} />
          <button type="button" className="imp-drop" onClick={() => fileRef.current.click()}>
            <FileUp />
            <b>{file ? file.name : useAi ? 'Faylni tanlang: Word, PDF, rasm yoki matn' : 'Word faylni tanlang (.docx)'}</b>
            <small>{useAi
              ? "AI istalgan ko'rinishdagi buyruq yoki ijro rejasidan topshiriq, asosiy mas'ul va muddatni topadi"
              : "Jadvalda «Asosiy mas'ul», «Hamkor ijrochilar» va «Muddat» ustunlari bo'lishi kerak"}</small>
          </button>
          <label className="check-line">
            <input type="checkbox" checked={latin} onChange={(e) => setLatin(e.target.checked)} />
            Kirill matnni lotin yozuviga o'girish
          </label>
          {useAi && (
            <>
              <label className="check-line">
                <input type="checkbox" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} />
                Mas'uli aniq topilgan topshiriqlarni darhol yuborish
              </label>
              <label className="check-line">
                <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
                Asl faylni har bir topshiriqqa biriktirish
              </label>
              <span className="hint">
                Fayl matni tahlil uchun AI xizmatiga (Anthropic) yuboriladi. Xodimlar ro'yxati yuborilmaydi —
                ismlar shu serverda moslanadi. Mas'ul yoki hamkori shubhali qatorlar yuborilmaydi, ularni o'zingiz
                tekshirasiz.
              </span>
            </>
          )}
          {error && <Alert kind="error">{error}</Alert>}
          <div className="btn-group">
            <button type="button" className="btn primary lg" disabled={busy || !file} onClick={read}>
              {busy ? <LoaderCircle className="spin" /> : useAi ? <Sparkles /> : <FileText />}
              {busy && useAi ? 'AI o\'qimoqda…' : useAi && autoSend ? "O'qish va yuborish" : "Faylni o'qish"}
            </button>
          </div>
        </div>
      ) : (
        <div className="stack">
          <div className="card imp-summary">
            <span><FileText size={16} /> <b>{file?.name}</b></span>
            <span className="pill teal">{rows.length} ta topshiriq</span>
            <span className="pill green">{chosen.length - bad} tasi tayyor</span>
            {bad > 0 && <span className="pill red">{bad} tasida kamchilik</span>}
            {rows.length - chosen.length > 0 && <span className="pill gray">{rows.length - chosen.length} tasi yuborilmaydi</span>}
            <button type="button" className="btn ghost sm" onClick={() => { setRows(null); setError('') }}>Boshqa fayl</button>
          </div>
          {sent > 0 && (
            <Alert kind="success">
              {sent} ta topshiriq mas'ullarga yuborildi. Quyidagi {rows.filter((r) => r.include).length} tasida
              mas'ul yoki muddat aniq emas — tekshirib, yuboring.
            </Alert>
          )}
          {missingDl > 0 && (
            <div className="card imp-bulk">
              <span><CalendarClock size={16} /> <b>{missingDl} ta topshiriqda muddat yo'q yoki o'tib bo'lgan</b></span>
              <input type="datetime-local" value={bulkDl} onChange={(e) => setBulkDl(e.target.value)} />
              <button type="button" className="btn soft" onClick={applyBulk}><Check /> Ularga shu muddatni qo'yish</button>
            </div>
          )}
          <Alert kind="info">
            Har bir qatorni tekshiring: asosiy mas'ul, hamkor ijrochilar va muddat to'g'rimi. Topshiriq ikkalasiga
            ham boradi; hamkorlarda «Hamkor ijrochi» belgisi bo'ladi.
          </Alert>
          {rows.map((r, i) => (
            <Row key={i} r={r} error={rowErrors[r.no]} onChange={(n) => setRows(rows.map((x, j) => (j === i ? n : x)))} />
          ))}
          <div className="form-foot imp-foot">
            <label className="check-line">
              <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
              Asl faylni har bir topshiriqqa biriktirish
            </label>
            {error && <Alert kind="error">{error}</Alert>}
            <div className="btn-group">
              <Link className="btn" to="/topshiriqlar">Bekor qilish</Link>
              <button type="button" className="btn primary lg" disabled={busy || !chosen.length} onClick={send}>
                {busy ? <LoaderCircle className="spin" /> : <Send />} {chosen.length} ta topshiriqni yuborish
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
