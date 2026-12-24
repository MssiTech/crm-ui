// Fayldan topshiriqlar: fayl o'qiladi (jadval yoki AI) -> rahbar ko'rib tasdiqlaydi -> asosiy mas'ullarga va
// hamkor ijrochilarga yuboriladi (hamkorlar ijroda «Hamkor ijrochi» belgisi bilan ko'rinadi).
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  CalendarClock, Check, ChevronDown, ChevronLeft, FileText, FileUp, LoaderCircle, Repeat, Search, Send, Sparkles, TriangleAlert,
  UserCheck, Users, X,
} from 'lucide-react'
import { get, qs, upload } from '../api'
import { useAuth } from '../auth'
import { Alert } from '../components/ui'
import { canImportTasks, PRIORITIES, RECURRENCES } from '../labels'
import { t } from '../i18n'

const nowLocal = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

const REC_HINT = {
  daily: "Har kuni yangi ijro yaratiladi, muddati — shu kun 18:00",
  weekly: 'Har dushanba yangi ijro, muddati — yakshanba 18:00',
  monthly: "Har oyning 1-kuni yangi ijro, muddati — oy oxiri 18:00",
}
const once = (r) => (r.recurrence || 'once') === 'once'

function rowProblem(r) {
  if (!r.title.trim()) return t("Sarlavha bo'sh")
  if (!r.assignees.length) return t("Asosiy mas'ul tanlanmagan")
  if (!once(r)) return ''
  if (!r.deadline) return t('Muddat kiritilmagan')
  if (r.deadline <= nowLocal()) return t("Muddat o'tib bo'lgan — yangi muddat qo'ying")
  if (!r.assignees.length) return t("Asosiy mas'ul tanlanmagan")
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
      {from && <div className="imp-from muted small">{t('Faylda:')} {from}</div>}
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
          <TriangleAlert /> {t('Faylda «{name}» → {user}: taxminan tanlandi, tekshiring', { name: p.name, user: p.user.full_name })}
        </span>
      ))}
      {people.filter((p) => p.skip || p.group).map((p, i) => (
        <span key={i} className="pill gray">{p.name}: {p.note}</span>
      ))}
      {list.length > 0 && (
        <div className="picked">
          {list.map((u) => (
            <span key={u.id} className="picked-chip">{u.full_name || u.username}{u.position ? ` · ${u.position}` : ''}
              <button type="button" aria-label={t('Olib tashlash')} onClick={() => onChange(list.filter((a) => a.id !== u.id))}><X /></button>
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
    const timer = setTimeout(() => get(`/staff/${qs({ search: q.trim() })}`).then(setFound).catch(() => {}), 300)
    return () => clearTimeout(timer)
  }, [q])
  const list = found.filter((u) => !exclude.includes(u.id))
  return (
    <div className="search-pop">
      <div className="input-wrap"><Search /><input placeholder={t('Xodimni qidirish…')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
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
      {q.trim().length >= 2 && !list.length && <div className="muted small" style={{ padding: '6px 2px' }}>{t('Topilmadi')}</div>}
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
        {!once(r) && <span className="pill teal"><Repeat size={12} /> {RECURRENCES[r.recurrence]}</span>}
      </div>

      {r.include && (
        <div className="imp-body">
          <div className="imp-grid">
            <div className="stack" style={{ gap: 14 }}>
              <PeopleField icon={UserCheck} label={t("Asosiy mas'ul")} from={r.responsible_text} people={r.people}
                list={r.assignees} onChange={(v) => set('assignees', v)} exclude={coIds} />
              <PeopleField icon={Users} label={t('Hamkor ijrochilar')} from={r.co_text} people={r.co_people || []}
                list={r.co_assignees} onChange={(v) => set('co_assignees', v)} exclude={ids} optional />
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <label className="field">
                <span><Repeat size={14} /> {t('Takrorlanishi')}</span>
                <select value={r.recurrence || 'once'} onChange={(e) => set('recurrence', e.target.value)}>
                  {Object.entries(RECURRENCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              {once(r) ? (
                <label className="field">
                  <span><CalendarClock size={14} /> {t('Muddat')}</span>
                  <input type="datetime-local" value={r.deadline} onChange={(e) => set('deadline', e.target.value)} />
                </label>
              ) : (
                <div className="hint">
                  {t(REC_HINT[r.recurrence])}. {t("Xodim har davr uchun alohida hisobot yuboradi; muddatga 2 soat qolganda botga eslatma boradi.")}
                  {r.co_assignees.length > 0 && <div className="text-warning">{t("Takroriy topshiriqda hamkor ijrochilarga takrorlanmaydi — kerak bo'lsa ularni asosiy mas'ulga qo'shing.")}</div>}
                </div>
              )}
              <label className="field">
                <span>{t('Muhimlik')}</span>
                <select value={r.priority} onChange={(e) => set('priority', e.target.value)}>
                  {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </label>
            </div>
          </div>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(!open)}>
            <ChevronDown style={{ transform: open ? 'rotate(180deg)' : 'none' }} /> {t('Topshiriq matni')}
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
  title: r.title.trim(), description: r.description, priority: r.priority, recurrence: r.recurrence || 'once',
  deadline: once(r) ? new Date(r.deadline).toISOString() : null, assignees: r.assignees.map((a) => a.id),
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
  const [onBehalf, setOnBehalf] = useState('') // kotiba: qaysi rahbar nomidan yuboriladi

  useEffect(() => {
    get('/tasks/import-config/').then((c) => {
      setCfg(c); setUseAi(c.ai)
      if (c.leaders?.length) setOnBehalf(String(c.leaders[0].id))
    }).catch(() => {})
  }, [])
  const leaders = cfg.leaders || []
  const behalf = leaders.find((l) => String(l.id) === onBehalf)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!canImportTasks(user)) return <Navigate to="/topshiriqlar" replace />

  const read = async () => {
    if (!file) return setError(t('Faylni tanlang.'))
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
          recurrence: it.recurrence || 'once',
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
        await upload('/tasks/import/', { items: JSON.stringify(ready.map(toItem)), file: attach ? file : undefined, on_behalf: onBehalf || undefined })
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
  const needDl = (r) => r.include && once(r) && (!r.deadline || r.deadline <= nowLocal())
  const missingDl = rows ? rows.filter(needDl).length : 0
  const applyBulk = () => {
    if (!bulkDl || bulkDl <= nowLocal()) return setError(t('Kelajakdagi muddatni tanlang.'))
    setRows(rows.map((r) => (needDl(r) ? { ...r, deadline: bulkDl } : r)))
    setError('')
  }
  const bad = chosen.filter((r) => rowProblem(r)).length

  const send = async () => {
    if (!chosen.length) return setError(t('Kamida bitta topshiriqni belgilang.'))
    if (bad) return setError(t('{n} ta topshiriqda kamchilik bor — qizil bilan belgilangan.', { n: bad }))
    setBusy(true)
    setError('')
    setRowErrors({})
    try {
      const items = chosen.map(toItem)
      await upload('/tasks/import/', { items: JSON.stringify(items), file: attach ? file : undefined, on_behalf: onBehalf || undefined })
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
      {user.can_assign_tasks
        ? <Link to="/topshiriqlar/yangi" className="back-link"><ChevronLeft /> {t('Topshiriq berish')}</Link>
        : <Link to="/topshiriqlar?box=given" className="back-link"><ChevronLeft /> {t('Topshiriqlar')}</Link>}
      <div className="page-head">
        <div>
          <h1>{t('Fayldan topshiriqlar')}</h1>
          <div className="sub">{t("Buyruq yoki ijro rejasidan topshiriqlar olinadi — asosiy mas'ul va hamkor ijrochilarga yuboriladi")}</div>
        </div>
      </div>

      {!rows ? (
        <div className="card stack imp-upload">
          {leaders.length > 0 && (
            <label className="field">
              <span>{t('Kimning nomidan')}</span>
              <select value={onBehalf} onChange={(e) => setOnBehalf(e.target.value)}>
                {leaders.map((l) => <option key={l.id} value={l.id}>{l.name} — {l.position || l.role_display}</option>)}
              </select>
              <small className="hint">{t("Topshiriqlar shu rahbar nomidan yuboriladi, hisobotlarni ham u qabul qiladi. Siz ijrosini kuzatib borasiz.")}</small>
            </label>
          )}
          {cfg.ai && (
            <div className="segmented imp-mode">
              <button type="button" className={useAi ? 'on' : ''} onClick={() => { setUseAi(true); setError('') }}><Sparkles size={15} /> {t("AI bilan o'qish")}</button>
              <button type="button" className={!useAi ? 'on' : ''} onClick={() => { setUseAi(false); setError('') }}><FileText size={15} /> {t('Jadvalli Word')}</button>
            </div>
          )}
          <input ref={fileRef} type="file" hidden accept={useAi ? cfg.ai_extensions.join(',') : '.docx'}
            onChange={(e) => { setFile(e.target.files?.[0] || null); setError(''); e.target.value = '' }} />
          <button type="button" className="imp-drop" onClick={() => fileRef.current.click()}>
            <FileUp />
            <b>{file ? file.name : useAi ? t('Faylni tanlang: Word, PDF, rasm yoki matn') : t('Word faylni tanlang (.docx)')}</b>
            <small>{useAi
              ? t("AI istalgan ko'rinishdagi buyruq yoki ijro rejasidan topshiriq, asosiy mas'ul va muddatni topadi")
              : t("Jadvalda «Asosiy mas'ul», «Hamkor ijrochilar» va «Muddat» ustunlari bo'lishi kerak")}</small>
          </button>
          <label className="check-line">
            <input type="checkbox" checked={latin} onChange={(e) => setLatin(e.target.checked)} />
            {t("Kirill matnni lotin yozuviga o'girish")}
          </label>
          {useAi && (
            <>
              <label className="check-line">
                <input type="checkbox" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} />
                {t("Mas'uli aniq topilgan topshiriqlarni darhol yuborish")}
              </label>
              <label className="check-line">
                <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
                {t('Asl faylni har bir topshiriqqa biriktirish')}
              </label>
              <span className="hint">
                {t("Fayl matni tahlil uchun AI xizmatiga ({provider}) yuboriladi. Xodimlar ro'yxati yuborilmaydi — ismlar shu serverda moslanadi. Mas'ul yoki hamkori shubhali qatorlar yuborilmaydi, ularni o'zingiz tekshirasiz.", { provider: cfg.provider || 'AI' })}
              </span>
            </>
          )}
          {error && <Alert kind="error">{error}</Alert>}
          <div className="btn-group">
            <button type="button" className="btn primary lg" disabled={busy || !file} onClick={read}>
              {busy ? <LoaderCircle className="spin" /> : useAi ? <Sparkles /> : <FileText />}
              {busy && useAi ? t("AI o'qimoqda…") : useAi && autoSend ? t("O'qish va yuborish") : t("Faylni o'qish")}
            </button>
          </div>
        </div>
      ) : (
        <div className="stack">
          {behalf && <Alert kind="info">{t('Topshiriqlar {name} nomidan yuboriladi.', { name: behalf.name })}</Alert>}
          <div className="card imp-summary">
            <span><FileText size={16} /> <b>{file?.name}</b></span>
            <span className="pill teal">{t('{n} ta topshiriq', { n: rows.length })}</span>
            <span className="pill green">{t('{n} tasi tayyor', { n: chosen.length - bad })}</span>
            {bad > 0 && <span className="pill red">{t('{n} tasida kamchilik', { n: bad })}</span>}
            {rows.length - chosen.length > 0 && <span className="pill gray">{t('{n} tasi yuborilmaydi', { n: rows.length - chosen.length })}</span>}
            <button type="button" className="btn ghost sm" onClick={() => { setRows(null); setError('') }}>{t('Boshqa fayl')}</button>
          </div>
          {sent > 0 && (
            <Alert kind="success">
              {t("{sent} ta topshiriq mas'ullarga yuborildi. Quyidagi {n} tasida mas'ul yoki muddat aniq emas — tekshirib, yuboring.", { sent, n: rows.filter((r) => r.include).length })}
            </Alert>
          )}
          {missingDl > 0 && (
            <div className="card imp-bulk">
              <span><CalendarClock size={16} /> <b>{t("{n} ta topshiriqda muddat yo'q yoki o'tib bo'lgan", { n: missingDl })}</b></span>
              <input type="datetime-local" value={bulkDl} onChange={(e) => setBulkDl(e.target.value)} />
              <button type="button" className="btn soft" onClick={applyBulk}><Check /> {t("Ularga shu muddatni qo'yish")}</button>
            </div>
          )}
          <Alert kind="info">
            {t("Har bir qatorni tekshiring: asosiy mas'ul, hamkor ijrochilar va muddat to'g'rimi. Topshiriq ikkalasiga ham boradi; hamkorlarda «Hamkor ijrochi» belgisi bo'ladi.")}
          </Alert>
          {rows.map((r, i) => (
            <Row key={i} r={r} error={rowErrors[r.no]} onChange={(n) => setRows(rows.map((x, j) => (j === i ? n : x)))} />
          ))}
          <div className="form-foot imp-foot">
            <label className="check-line">
              <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
              {t('Asl faylni har bir topshiriqqa biriktirish')}
            </label>
            {error && <Alert kind="error">{error}</Alert>}
            <div className="btn-group">
              <Link className="btn" to="/topshiriqlar">{t('Bekor qilish')}</Link>
              <button type="button" className="btn primary lg" disabled={busy || !chosen.length} onClick={send}>
                {busy ? <LoaderCircle className="spin" /> : <Send />} {t('{n} ta topshiriqni yuborish', { n: chosen.length })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
