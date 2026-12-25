import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  CheckCheck, ChevronLeft, ChevronRight, CircleCheck, Clock, Download, Eye, FileWarning, Inbox, LoaderCircle,
  MailOpen, Paperclip, Search, Send, TriangleAlert, User,
} from 'lucide-react'
import { download, get, qs, upload } from '../api'
import { useAuth } from '../auth'
import Pager from '../components/Pager'
import { Alert, Empty, Skeletons } from '../components/ui'
import { fmtDateTime } from '../labels'
import { ReportFile, ReportFileRules } from './TaskDetail'
import { t } from '../i18n'
import { warnLabel, warnLaw } from '../components/ReturnWarn'

const STATE = {
  pending: ['red', Clock, 'Yozilmagan'],
  submitted: ['amber', MailOpen, 'Yangi xat'],
  seen: ['green', CheckCheck, "O'qilgan"],
}
function LevelPill({ e }) {
  if (e.reason !== 'return' || !e.level) return null
  return <span className="pill red solid"><TriangleAlert size={12} /> {warnLabel(e.level)}</span>
}
function StatePill({ e }) {
  const [tone, Icon, label] = STATE[e.state]
  // xodimga «yangi xat/o'qilgan» o'rniga — «yuborilgan»
  const text = e.mine && e.state !== 'pending' ? t('Yuborilgan') : t(label)
  return <span className={`pill ${tone}`}><Icon size={12} /> {text}</span>
}

// Ro'yxat: «Mendan so'ralgan» (xodim) va «Men so'ragan» (rahbar)
// personal — xodimning «Ogohlantirishlarim» bo'limi: faqat o'ziga kelgan ogohlantirishlar
export default function Explanations({ personal = false }) {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [counts, setCounts] = useState(null)
  const [data, setData] = useState(null)
  const [search, setSearch] = useState(params.get('search') || '')
  const leader = user.can_assign_tasks || user.role === 'admin'
  const hasMine = user.receives_tasks || (counts && counts.mine_pending + counts.mine_done > 0)
  const box = personal ? 'mine' : params.get('box') || (leader && !hasMine ? 'given' : (counts && !counts.mine_pending && counts.given_new ? 'given' : 'mine'))
  const state = personal ? '' : params.get('state') || '' // xodimga — faqat «Hammasi»
  const page = Number(params.get('page') || 1)

  useEffect(() => { get('/explanations/counts/').then(setCounts).catch(() => setCounts({})) }, [])
  useEffect(() => {
    if (!counts) return
    setData(null)
    get(`/explanations/${qs({ box, state, page, search: params.get('search') })}`).then(setData)
  }, [counts, box, state, page, params])
  useEffect(() => {
    const timer = setTimeout(() => { if (search !== (params.get('search') || '')) update({ search }) }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries({ page: '', ...patch }).forEach(([k, v]) => (v !== '' && v != null ? next.set(k, v) : next.delete(k)))
    setParams(next)
  }

  const c = counts || {}
  const boxes = [
    ...(hasMine ? [['mine', t('Ogohlantirishlarim'), Inbox, c.mine_pending]] : []),
    ...(leader ? [['given', t("Men so'ragan"), Send, c.given_new]] : []),
  ]
  const states = box === 'given'
    ? [['', t('Hammasi')], ['submitted', t('Yangi xatlar'), c.given_new, true], ['pending', t('Yozilmagan'), c.given_pending], ['seen', t("O'qilgan"), c.given_seen]]
    : [['', t('Hammasi')], ['pending', t('Yozishim kerak'), c.mine_pending, true], ['done', t('Yuborilgan'), c.mine_done]]
  const pages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{personal ? t('Ogohlantirishlarim') : t('Tushuntirish xatlari')}</h1>
          <div className="sub">{personal
            ? t("Muddati o'tgan yoki hisoboti qayta-qayta qaytarilgan topshiriqlaringiz bo'yicha ogohlantirishlar. Har biriga tushuntirish xati yozing.")
            : box === 'given'
            ? t("Muddati o'tgan yoki hisoboti qayta-qayta qaytarilgan topshiriqlar bo'yicha xodimlardan so'ralgan tushuntirish xatlari")
            : t("Muddati o'tgan yoki qaytarilgan topshiriqlaringiz bo'yicha so'ralgan tushuntirish xatlari")}</div>
        </div>
      </div>
      {!personal && boxes.length > 1 && (
        <div className="tabs">
          {boxes.map(([k, label, Icon, n]) => (
            <button key={k} className={box === k ? 'active' : ''} onClick={() => update({ box: k, state: '' })}>
              <Icon />{label}{n > 0 && <span className="tab-count">{n}</span>}
            </button>
          ))}
        </div>
      )}
      {!personal && <div className="tabs state-tabs">
        {states.map(([k, label, n, alert]) => (
          <button key={k || 'all'} className={state === k ? 'active' : ''} onClick={() => update({ state: k })}>
            {label}{n > 0 && <span className={`tab-count ${alert ? '' : 'soft'}`}>{n}</span>}
          </button>
        ))}
      </div>}
      {box === 'given' && (
        <div className="filters">
          <div className="input-wrap"><Search /><input placeholder={t('Qidirish: xodim, topshiriq…')} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        </div>
      )}

      {!data ? <Skeletons n={3} /> : data.results.length === 0 ? (
        <Empty icon={personal ? CircleCheck : FileWarning}
          title={box === 'given' ? t("Bu bo'limda xat yo'q") : personal ? t("Sizda ogohlantirish yo'q") : t("Sizdan tushuntirish xati so'ralmagan")}>
          {personal && <p className="muted">{t("Topshiriqlarni o'z vaqtida bajaryapsiz — shunday davom eting!")}</p>}
        </Empty>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {data.results.map((e) => (
            <Link key={e.id} to={`/tushuntirish-xatlari/${e.id}`} className={`card app-item exp-item s-${e.state} ${!e.mine && e.state === 'submitted' ? 'unread' : ''}`}>
              <div className="exp-main">
                <div className="exp-title">
                  <b>{box === 'given' ? e.employee_name : e.tasks.map((x) => x.title).join(', ')}</b>
                  <LevelPill e={e} />
                  <StatePill e={e} />
                </div>
                <div className="muted small exp-meta">
                  {box === 'given'
                    ? <span>{e.tasks.length === 1 ? e.tasks[0].title : t('{n} ta topshiriq', { n: e.tasks.length })}{e.employee_department ? ` · ${e.employee_department}` : ''}</span>
                    : <span><User size={12} /> {e.requested_by_name}</span>}
                  {e.reason === 'return' && <span><TriangleAlert size={12} /> {t('{n}-marta qaytarilgan', { n: e.returns })}</span>}
                  <span><Clock size={12} /> {t("So'raldi")}: {fmtDateTime(e.created_at)}</span>
                  {e.submitted_at && <span><Send size={12} /> {t('Yuborildi')}: {fmtDateTime(e.submitted_at)}</span>}
                  {e.file_name && <span><Paperclip size={12} /> {e.file_name}</span>}
                </div>
                {e.text && <div className="exp-snippet">{e.text}</div>}
              </div>
              <ChevronRight className="muted" />
            </Link>
          ))}
        </div>
      )}
      {data && <Pager page={page} pages={pages} total={data.count} onChange={(p) => update({ page: p })} />}
    </>
  )
}

// Bitta xat: xodim yozadi va yuboradi; rahbar o'qiydi (ochilganda «o'qilgan» bo'ladi)
export function ExplanationDetail() {
  const { user } = useAuth()
  const { id } = useParams()
  const nav = useNavigate()
  const [e, setE] = useState(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [fileErr, setFileErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const load = useCallback(() => {
    get(`/explanations/${id}/`).then((d) => { setE(d); window.dispatchEvent(new Event('notifications-changed')) })
      .catch((err) => setError(err.status === 404 ? t('Tushuntirish xati topilmadi.') : err.message))
  }, [id])
  useEffect(load, [load])

  if (error && !e) return <Alert kind="error">{error}</Alert>
  if (!e) return <Skeletons n={3} />

  const canWrite = e.mine && e.state === 'pending'
  const submit = async (ev) => {
    ev.preventDefault()
    const fail = (m) => { setError(m); window.scrollTo({ top: 0, behavior: 'smooth' }) }
    if (text.trim().length < 10) return fail(t('Tushuntirish xati matnini yozing (kamida 10 ta belgi).'))
    if (!files.length) return fail(t("Yozilgan tushuntirish xatini fayl qilib yuklang (imzolangan xatning skani yoki rasmi)."))
    setBusy(true)
    setError('')
    try {
      setE(await upload(`/explanations/${e.id}/submit/`, { text: text.trim(), file: files[0] }))
      setSent(true)
      window.dispatchEvent(new Event('notifications-changed'))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="back-link" onClick={() => nav(-1)}><ChevronLeft /> {e.mine && !(user.can_assign_tasks || user.role === 'admin') ? t('Ogohlantirishlarim') : t('Tushuntirish xatlari')}</button>
      <div className="detail-head">
        <div>
          <h1>{e.mine ? t('Tushuntirish xati') : t('{name} — tushuntirish xati', { name: e.employee_name })}</h1>
          <div className="row"><LevelPill e={e} /><StatePill e={e} /></div>
        </div>
      </div>
      {sent && <Alert kind="success" style={{ marginBottom: 16 }}>{t('Tushuntirish xatingiz rahbarga yuborildi.')}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}

      <div className="detail-grid">
        <div className="stack">
          {e.reason === 'return' && (
            <div className="explain-alert">
              <TriangleAlert />
              <div>
                <b>{t('Ogohlantirish: {label}', { label: warnLabel(e.level) })}</b>
                <div>{t("«{title}» topshirig'i bo'yicha hisobot {n}-marta qaytarildi.", { title: e.tasks[0]?.title || '', n: e.returns })}</div>
                <div className="explain-note">{t('Asos')}: {warnLaw(e.level)}</div>
              </div>
            </div>
          )}
          {canWrite ? (
            <form className="card stack" onSubmit={submit}>
              <h2><FileWarning size={19} /> {t('Tushuntirish xatini yozing')}</h2>
              <p className="muted small">{e.reason === 'return' ? t("Hisobotingiz nima sababdan qayta-qayta qaytarilganini va kamchiliklarni qachon tuzatishingizni yozing. Xat rahbarga sayt va Telegram orqali boradi. Yuborilgach o'zgartirib bo'lmaydi.") : t("Topshiriq nima sababdan muddatida bajarilmaganini yozing. Xat rahbarga sayt va Telegram orqali boradi. Yuborilgach o'zgartirib bo'lmaydi.")}</p>
              <label className="field">
                <span>{t('Xat matni')}</span>
                <textarea rows={8} maxLength={5000} value={text} onChange={(x) => setText(x.target.value)}
                  placeholder={t("Masalan: Bo'limda bemorlar soni ko'p bo'lgani sababli hisobotni o'z vaqtida tayyorlay olmadim. Ertaga soat 12:00 gacha topshiraman.")} />
              </label>
              <div className="field">
                <span>{t('Yozilgan xat fayli')} <span className="text-danger">*</span></span>
                <div className="muted small" style={{ marginBottom: 6 }}>{t("Qo'lda yozilgan va imzolangan xatning skani yoki rasmi (PDF, JPG, PNG, Word).")}</div>
                <ReportFile files={files} onChange={(f) => { setFiles(f); setError('') }} onError={setFileErr} label={t('Xat faylini yuklash')} />
              </div>
              {fileErr && <Alert kind="error">{fileErr}</Alert>}
              <ReportFileRules />
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button className="btn danger" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Send />} {t('Rahbarga yuborish')}</button>
              </div>
            </form>
          ) : e.state === 'pending' ? (
            <div className="card">
              <h2><Clock size={19} /> {t('Xodim hali yozmagan')}</h2>
              <p className="muted">{t("{name} tushuntirish xatini yuborgach, shu yerda ko'rinadi va sizga xabar keladi.", { name: e.employee_name })}</p>
            </div>
          ) : (
            <div className="card">
              <h2><MailOpen size={19} /> {t('Xat matni')}</h2>
              <div className="reason exp-text">{e.text}</div>
              {e.file_url && <FileLink url={e.file_url} name={e.file_name} />}
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <h2><Eye size={19} /> {t("Ma'lumot")}</h2>
            <dl className="info-list">
              <div><dt>{t('Xodim')}</dt><dd>{e.employee_name}{e.employee_department ? ` · ${e.employee_department}` : ''}</dd></div>
              <div><dt>{t("So'radi")}</dt><dd>{e.requested_by_name}</dd></div>
              <div><dt>{t("So'ralgan vaqt")}</dt><dd>{fmtDateTime(e.created_at)}</dd></div>
              {e.submitted_at && <div><dt>{t('Yuborilgan')}</dt><dd>{fmtDateTime(e.submitted_at)}</dd></div>}
              {e.seen_at && !e.mine && <div><dt>{t("O'qilgan")}</dt><dd>{fmtDateTime(e.seen_at)}</dd></div>}
            </dl>
            {e.comment && <div className="explain-note" style={{ marginTop: 10 }}>{e.reason === 'return' ? t('Qaytarish sababi') : t('Rahbar izohi')}: {e.comment}</div>}
          </div>
          <div className="card">
            <h2><CircleCheck size={19} /> {e.reason === 'return' ? t('Qaytarilgan topshiriq') : t("Muddati o'tgan topshiriqlar")}</h2>
            <ul className="exp-tasks">
              {e.tasks.map((x) => (
                <li key={x.assignment}>
                  <Link to={e.mine ? `/topshiriqlar/${x.assignment}` : `/topshiriqlar/berilgan/${x.task}`}>{x.title}</Link>
                  {e.reason === 'return'
                    ? <small className="text-danger">{t('{n}-marta qaytarilgan', { n: e.returns })}</small>
                    : <small className="text-danger">{t('Muddat')}: {fmtDateTime(x.due_at)}</small>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}

function FileLink({ url, name }) {
  const [err, setErr] = useState('')
  return (
    <ul className="file-list dl" style={{ marginTop: 12 }}>
      <li>
        <Paperclip size={14} />
        <span className="fname">{name}</span>
        <button className="btn ghost sm" onClick={() => download(url, name).catch((x) => setErr(x.message))}><Download /> {t('Yuklab olish')}</button>
      </li>
      {err && <Alert kind="error">{err}</Alert>}
    </ul>
  )
}

// Bosh sahifadagi signal: xodimdan so'ralgan yozilmagan xatlar / rahbarga kelgan yangi xatlar
export function ExplainBanner() {
  const [c, setC] = useState(null)
  const { user } = useAuth()
  useEffect(() => { get('/explanations/counts/').then((d) => setC({ ...d, leader: user.can_assign_tasks || user.role === 'admin' })).catch(() => {}) }, [user])
  if (!c || !(c.mine_pending || c.given_new)) return null
  return (
    <div className="stack" style={{ gap: 10, marginBottom: 16 }}>
      {c.mine_pending > 0 && (
        <Link to={c.leader ? '/tushuntirish-xatlari?box=mine&state=pending' : '/ogohlantirishlarim'} className="explain-alert explain-link">
          <FileWarning />
          <div>
            <b>{t("Sizdan {n} ta tushuntirish xati so'ralgan", { n: c.mine_pending })}</b>
            <div>{t("Muddati o'tgan yoki qaytarilgan topshiriq bo'yicha tushuntirish xati yozishingiz kerak. Bosing va yozing.")}</div>
          </div>
          <ChevronRight />
        </Link>
      )}
      {c.given_new > 0 && (
        <Link to="/tushuntirish-xatlari?box=given&state=submitted" className="explain-alert explain-link amber">
          <MailOpen />
          <div>
            <b>{t('{n} ta yangi tushuntirish xati keldi', { n: c.given_new })}</b>
            <div>{t("Xodimlar yuborgan tushuntirish xatlarini o'qing.")}</div>
          </div>
          <ChevronRight />
        </Link>
      )}
    </div>
  )
}
