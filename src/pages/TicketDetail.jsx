import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  Ban, Building2, Check, ChevronLeft, CircleCheck, CircleHelp, Clock, Hand, Headset, History, LoaderCircle, MapPin,
  MessageSquare, Phone, Play, RotateCcw, Send, ThumbsDown, ThumbsUp, User, Wrench,
} from 'lucide-react'
import { blobUrl, get, post } from '../api'
import { Confirm } from '../components/Modal'
import Pill from '../components/Pill'
import { CATEGORY_ICONS } from '../components/TicketList'
import { Alert, Skeletons } from '../components/ui'
import { fmtDateTime, TICKET_STATUSES } from '../labels'
import { t } from '../i18n'

const EVENT_STYLE = {
  create: [Send, 'tone-blue'], take: [Hand, 'tone-violet'], start: [Wrench, 'tone-amber'], resolve: [Check, 'tone-teal'],
  confirm: [ThumbsUp, 'tone-green'], reopen: [RotateCcw, 'tone-red'], cancel: [Ban, 'tone-red'], comment: [MessageSquare, 'tone-blue'],
}

const STEPS = [
  ['yangi', 'Yangi'], ['qabul_qilindi', 'Qabul qilindi'], ['jarayonda', 'Jarayonda'], ['hal_qilindi', 'Hal qilindi'], ['yopildi', 'Yopildi'],
]

function Steps({ status }) {
  const cur = STEPS.findIndex(([k]) => k === status)
  return (
    <div className="card progress">
      {STEPS.map(([k, label], i) => {
        const done = i < cur || status === 'yopildi'
        const current = i === cur && status !== 'yopildi'
        return (
          <div key={k} className={`p-step ${done ? 'done' : current ? 'current' : ''}`}>
            <div className="p-dot">{done ? <Check /> : i + 1}</div>
            <div className="p-label">{t(label)}</div>
          </div>
        )
      })}
    </div>
  )
}

function Photo({ url }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let u
    blobUrl(url).then((x) => { u = x; setSrc(x) }).catch(() => {})
    return () => u && URL.revokeObjectURL(u)
  }, [url])
  if (!src) return null
  return <a href={src} target="_blank" rel="noreferrer" className="ticket-photo"><img src={src} alt={t('Murojaat rasmi')} /></a>
}

function ActionBox({ tk, onDone }) {
  const acts = tk.allowed_actions
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)

  const run = async (name) => {
    setConfirm(false)
    if (name === 'reopen' && !comment.trim()) return setError(t("Nima hal bo'lmaganini yozing."))
    if (name === 'comment' && !comment.trim()) return setError(t('Izoh yozing.'))
    setBusy(name)
    setError('')
    try {
      onDone(await post(`/tickets/${tk.id}/${name}/`, { comment }), name)
      setComment('')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const Btn = ({ name, kind, icon: Icon, children, onClick }) => (
    <button className={`btn ${kind}`} disabled={!!busy} onClick={onClick || (() => run(name))}>
      {busy === name ? <LoaderCircle className="spin" /> : <Icon />} {children}
    </button>
  )
  const main = acts.filter((x) => x !== 'comment')

  let title = t('Izoh')
  let hint = ''
  let placeholder = t('Izoh yozing…')
  if (acts.includes('take')) { title = t('Yangi murojaat'); hint = t("Murojaatni olsangiz, u sizga biriktiriladi va boshqa AKT xodimlaridan yo'qoladi.") }
  else if (acts.includes('resolve')) { title = t('Ijro'); placeholder = t('Nima qilindi (masalan: kabel almashtirildi)…') }
  else if (acts.includes('confirm')) { title = t("Muammo hal bo'ldimi?"); hint = t('AKT xodimi muammoni hal qildi deb belgiladi. Tasdiqlang yoki qayta oching.'); placeholder = t("Hal bo'lmagan bo'lsa — nima muammo qoldi…") }

  return (
    <div className="card action-card stack">
      <h2 style={{ margin: 0 }}><Headset size={19} /> {title}</h2>
      {hint && <p className="muted small">{hint}</p>}
      {!acts.includes('take') && (
        <label className="field">
          <textarea rows={3} value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} placeholder={placeholder} />
        </label>
      )}
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group stretch">
        {main.includes('take') && <Btn name="take" kind="primary" icon={Hand}>{t('Men olaman')}</Btn>}
        {main.includes('start') && <Btn name="start" kind="soft" icon={Play}>{t('Ishni boshladim')}</Btn>}
        {main.includes('resolve') && <Btn name="resolve" kind="success" icon={CircleCheck}>{t('Hal qilindi')}</Btn>}
        {main.includes('confirm') && <Btn name="confirm" kind="success" icon={ThumbsUp}>{t("Ha, hal bo'ldi")}</Btn>}
        {main.includes('reopen') && <Btn name="reopen" kind="danger-outline" icon={ThumbsDown}>{t("Hal bo'lmadi")}</Btn>}
        {main.includes('cancel') && <Btn name="cancel" kind="danger-outline" icon={Ban} onClick={() => setConfirm(true)}>{t('Bekor qilish')}</Btn>}
        {acts.includes('comment') && !acts.includes('take') && <Btn name="comment" kind="" icon={MessageSquare}>{t('Izoh yuborish')}</Btn>}
      </div>
      {confirm && (
        <Confirm title={t('Murojaatni bekor qilasizmi?')} text={t("Muammo o'zi hal bo'lgan bo'lsa, murojaatni bekor qiling.")}
          confirmLabel={t('Ha, bekor qilish')} kind="danger" icon={Ban} onConfirm={() => run('cancel')} onClose={() => setConfirm(false)} />
      )}
    </div>
  )
}

function Info({ icon: Icon, label, children }) {
  return (
    <div className="info-item">
      <div className="ii-icon"><Icon /></div>
      <div><dt>{label}</dt><dd>{children}</dd></div>
    </div>
  )
}

export default function TicketDetail() {
  const { id } = useParams()
  const loc = useLocation()
  const [tk, setT] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState(loc.state?.created ? t("Murojaatingiz AKT xodimlariga yuborildi. Holat o'zgarganda xabar olasiz.") : '')

  const load = useCallback(() => {
    get(`/tickets/${id}/`).then(setT).catch((e) => setError(e.status === 404 ? t('Murojaat topilmadi.') : e.message))
  }, [id])
  useEffect(load, [load])

  if (error && !tk) return <Alert kind="error">{error}</Alert>
  if (!tk) return <Skeletons n={3} />

  const Icon = CATEGORY_ICONS[tk.category] || CircleHelp
  const MSG = {
    take: t('Murojaat sizga biriktirildi.'), start: t('Ish boshlandi.'), resolve: t('Hal qilindi — murojaatchi tasdiqlaydi.'),
    confirm: t('Rahmat! Murojaat yopildi.'), reopen: t('Murojaat qayta ochildi.'), cancel: t('Murojaat bekor qilindi.'), comment: t('Izoh yuborildi.'),
  }
  const onDone = (d, name) => {
    window.dispatchEvent(new Event('notifications-changed')) // menyudagi sonlarni yangilash
    setT(d)
    setMsg(MSG[name])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <Link to="/murojaatlar" className="back-link"><ChevronLeft /> {t('Murojaatlar')}</Link>
      <div className="detail-head">
        <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <div className={`app-icon pill-bg ${TICKET_STATUSES[tk.status]?.cls}`}><Icon /></div>
          <div>
            <h1>{t(tk.category_display)} <span className="muted" style={{ fontWeight: 500 }}>#{tk.id}</span></h1>
            <div className="row" style={{ marginTop: 8 }}>
              <Pill def={TICKET_STATUSES[tk.status]} />
              {tk.source === 'telegram' && <span className="pill gray"><Send size={12} /> {t('Telegram orqali')}</span>}
            </div>
          </div>
        </div>
      </div>

      {msg && <Alert kind="success" style={{ marginBottom: 16 }}>{msg}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {tk.status !== 'bekor' && <Steps status={tk.status} />}

      <div className="detail-grid">
        <div className="stack">
          {tk.allowed_actions.length > 0 && <ActionBox tk={tk} onDone={onDone} />}
          <div className="card">
            <h2><MessageSquare size={19} /> {t('Muammo')}</h2>
            <div className="reason">{tk.description}</div>
            {tk.photo_url && <Photo url={tk.photo_url} />}
            {tk.resolution && <Alert kind="success" style={{ marginTop: 12 }}><b>{t('Nima qilindi:')}</b> {tk.resolution}</Alert>}
            <div className="divider" />
            <dl className="info-list">
              <Info icon={User} label={t('Murojaatchi')}>{tk.author_name}{tk.author_position ? <div className="muted small">{tk.author_position}</div> : null}</Info>
              <Info icon={Building2} label={t("Bo'lim")}>{tk.department_name || '—'}</Info>
              {tk.location && <Info icon={MapPin} label={t('Joy')}>{tk.location}</Info>}
              {tk.author_phone && <Info icon={Phone} label={t('Telefon')}><a href={`tel:${tk.author_phone}`}>{tk.author_phone}</a></Info>}
              <Info icon={Headset} label={t('AKT xodimi')}>{tk.assignee_name || <span className="muted">{t('Hali olinmagan')}</span>}</Info>
              <Info icon={Clock} label={t('Yuborilgan')}>{fmtDateTime(tk.created_at)}</Info>
            </dl>
          </div>
        </div>
        <div className="card">
          <h2><History size={19} /> {t('Tarix')}</h2>
          <ul className="timeline">
            {tk.events.map((e) => {
              const [EIcon, tone] = EVENT_STYLE[e.action] || [Clock, 'tone-blue']
              return (
                <li key={e.id}>
                  <div className={`t-icon ${tone}`}><EIcon /></div>
                  <div className="t-who">{e.actor_name}</div>
                  <div className="t-what">{e.action_display}</div>
                  <div className="t-time">{fmtDateTime(e.created_at)}</div>
                  {e.comment && <div className={`t-comment ${e.action === 'reopen' ? 'reject' : ''}`}>{e.comment}</div>}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </>
  )
}
