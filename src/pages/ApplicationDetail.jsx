import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Briefcase, Building2, CalendarDays, Check, CheckCheck, ChevronLeft, CircleX, Clock, CornerUpLeft, FileText,
  Hash, History, Landmark, LoaderCircle, MessageSquare, Pencil, Printer, RotateCcw, Route, Send, Stethoscope, Undo2, User,
} from 'lucide-react'
import { get, openPdf, post } from '../api'
import AppForm from '../components/AppForm'
import Letter from '../components/Letter'
import { Confirm } from '../components/Modal'
import StatusBadge from '../components/StatusBadge'
import { Alert, Skeletons } from '../components/ui'
import { ACTIONS, fmtDate, fmtDateTime, STAGES } from '../labels'
import { t } from '../i18n'

const STEP_LABELS = {
  bolim_boshligi: "Bo'lim boshlig'i",
  kadr: 'Kadr',
  iqtisodchi: 'Bosh iqtisodchi',
  bosh_vrach: 'Bosh vrach',
  kadr_final: 'Kadr (yakunlash)',
  done: 'Tasdiqlandi',
}

const ACTION_ICONS = {
  approve: Check, reject: CircleX, return_to_kadr: CornerUpLeft, return_to_employee: Undo2,
  finalize: CheckCheck, resubmit: Send,
}

// Tarixdagi har bir amal uchun ikonka va rang
const HISTORY_STYLE = {
  submit: [Send, 'tone-blue'], resubmit: [RotateCcw, 'tone-blue'], approve: [Check, 'tone-green'],
  reject: [CircleX, 'tone-red'], return_to_kadr: [CornerUpLeft, 'tone-amber'],
  return_to_employee: [Undo2, 'tone-amber'], finalize: [CheckCheck, 'tone-green'],
}

function Progress({ app }) {
  const path = app.steps // backend hisoblaydi: kimdan boshlanadi, iqtisodchi bormi
  const cur = path.indexOf(app.stage)
  const back = app.status === 'qaytarilmoqda'
  return (
    <div className="card progress">
      {path.map((s, i) => {
        const done = app.stage === 'done' || i < cur
        const current = s === app.stage && app.stage !== 'done'
        const cls = done ? 'done' : current ? (back ? 'back' : 'current') : ''
        return (
          <div key={s} className={`p-step ${cls}`}>
            <div className="p-dot">{done ? <Check /> : current && back ? <Undo2 /> : i + 1}</div>
            <div className="p-label">{t(STEP_LABELS[s])}</div>
          </div>
        )
      })}
    </div>
  )
}

function ActionBox({ app, onDone }) {
  const [comment, setComment] = useState('')
  const [route, setRoute] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [editing, setEditing] = useState(false)
  const actions = app.allowed_actions
  const kadrApprove = app.stage === 'kadr' && actions.includes('approve')
  const returning = app.status === 'qaytarilmoqda'
  // Kadr yuborishda (va yakunlashda) ariza raqami va ta'tillar uchun ish davrini kiritadi
  const registering = (kadrApprove && !returning) || actions.includes('finalize')
  const [reg, setReg] = useState({
    reg_number: app.reg_number || app.suggested_reg_number || '',
    work_period_start: app.work_period_start || '',
    work_period_end: app.work_period_end || '',
  })
  const setRegField = (k) => (e) => { setReg({ ...reg, [k]: e.target.value }); setError('') }

  const run = async (name) => {
    setConfirm(null)
    setBusy(name)
    setError('')
    try {
      const regData = registering && ['approve', 'finalize'].includes(name)
        ? {
            reg_number: reg.reg_number.trim(),
            ...(app.needs_work_period && {
              work_period_start: reg.work_period_start || null, work_period_end: reg.work_period_end || null,
            }),
          }
        : {}
      const updated = await post(`/applications/${app.id}/${ACTIONS[name].path}/`, { comment, route, ...regData })
      setComment('')
      onDone(updated)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  const click = (name) => {
    if (name === 'reject' && !comment.trim()) return setError(t('Rad etish sababini yozing.'))
    if (name === 'approve' && kadrApprove && !route) return setError(t('Arizani kimga yuborishni tanlang.'))
    if (registering && ['approve', 'finalize'].includes(name)) {
      if (!reg.reg_number.trim()) return setError(t('Ariza raqamini kiriting.'))
      if (app.needs_work_period && (!reg.work_period_start || !reg.work_period_end)) {
        return setError(t("Ta'til qaysi ish davri uchun ekanini kiriting (…dan …gacha)."))
      }
      if (app.needs_work_period && reg.work_period_end < reg.work_period_start) {
        return setError(t("Ish davrining tugash sanasi boshlanishidan oldin bo'lmasin."))
      }
    }
    if (name === 'reject') {
      return setConfirm({
        name, kind: 'danger', icon: CircleX, title: t('Arizani rad etasizmi?'), label: t('Ha, rad etish'),
        text: t('Ariza sabab bilan birga orqaga qaytariladi.'),
      })
    }
    if (name === 'finalize') {
      return setConfirm({
        name, kind: 'success', icon: CheckCheck, title: t('Arizani yakunlaysizmi?'), label: t('Ha, tasdiqlash'),
        text: t("Ariza tasdiqlangan deb belgilanadi, xodim, bo'lim boshlig'i va katta hamshiraga xabar boradi."),
      })
    }
    run(name)
  }

  if (actions.includes('resubmit')) {
    return (
      <div className="card action-card returned stack">
        <h2 style={{ margin: 0 }}><RotateCcw size={19} /> {t('Ariza sizga qaytarildi')}</h2>
        {app.last_comment && <Alert kind="error"><b>{t('Sabab:')}</b> {app.last_comment}</Alert>}
        {editing ? (
          <AppForm
            initial={app}
            layout="stack"
            submitLabel={t('Qayta yuborish')}
            onSubmit={async (data) => onDone(await post(`/applications/${app.id}/resubmit/`, data))}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            <p className="muted small">{t("Arizani tuzatib qayta yuborsangiz, u yana boshidan ko'rib chiqiladi.")}</p>
            <div className="btn-group stretch">
              <button className="btn primary" onClick={() => setEditing(true)}><Pencil /> {t('Tuzatib qayta yuborish')}</button>
            </div>
          </>
        )}
      </div>
    )
  }

  const routes = [
    ['bosh_vrach', t('Bosh vrachga'), t("To'g'ridan-to'g'ri"), Stethoscope],
    ['iqtisodchi', t('Bosh iqtisodchiga'), t("So'ng Bosh vrachga"), Landmark],
  ].filter(([v]) => app.allowed_routes.includes(v))

  return (
    <div className="card action-card stack">
      <h2 style={{ margin: 0 }}><MessageSquare size={19} /> {t('Sizning qaroringiz')}</h2>
      {returning && app.last_comment && <Alert kind="warning"><b>{t('Rad etish sababi:')}</b> {app.last_comment}</Alert>}
      {returning && (
        <p className="muted small">
          {actions.includes('return_to_kadr')
            ? t("Ariza rad etildi. Uni Kadrlar bo'limiga qaytaring.")
            : t("Ariza rad etildi. Uni xodimga qaytaring — xodim, bo'lim boshlig'i va katta hamshira xabar oladi.")}
        </p>
      )}
      {kadrApprove && (
        <div className="field">
          <span><Route size={15} style={{ verticalAlign: -2 }} /> {t('Kimga yuborilsin?')}</span>
          <div className="route-choice">
            {routes.map(([v, l, sub, Icon]) => (
              <label key={v} className={`route-opt ${route === v ? 'on' : ''}`}>
                <input type="radio" name="route" value={v} checked={route === v} onChange={() => { setRoute(v); setError('') }} />
                <span className="ro-icon"><Icon /></span>
                <span><b>{l}</b><small>{sub}</small></span>
              </label>
            ))}
          </div>
        </div>
      )}
      {registering && (
        <div className="reg-box stack">
          <label className="field">
            <span><Hash size={15} style={{ verticalAlign: -2 }} /> {t('Ariza raqami')}</span>
            <input value={reg.reg_number} onChange={setRegField('reg_number')} maxLength={30} placeholder={t('Masalan: 125')} required />
            {!app.reg_number && app.suggested_reg_number && (
              <small className="hint">{t("Keyingi bo'sh raqam taklif qilindi — o'zgartirishingiz mumkin")}</small>
            )}
          </label>
          {app.needs_work_period && (
            <div className="field">
              <span><Briefcase size={15} style={{ verticalAlign: -2 }} /> {t("Ta'til qaysi ish davri uchun")}</span>
              <div className="grid-2">
                <label className="field">
                  <small className="muted">{t('dan')}</small>
                  <input type="date" value={reg.work_period_start} onChange={setRegField('work_period_start')} required />
                </label>
                <label className="field">
                  <small className="muted">{t('gacha')}</small>
                  <input type="date" value={reg.work_period_end} min={reg.work_period_start} onChange={setRegField('work_period_end')} required />
                </label>
              </div>
            </div>
          )}
        </div>
      )}
      {actions.includes('reject') && (
        <label className="field">
          <span>{t('Izoh')} <span className="muted" style={{ fontWeight: 500 }}>{t('— rad etishda majburiy')}</span></span>
          <textarea value={comment} onChange={(e) => { setComment(e.target.value); setError('') }} placeholder={t('Izoh yoki rad etish sababi…')} />
        </label>
      )}
      {error && <Alert kind="error">{error}</Alert>}
      <div className="btn-group stretch">
        {actions.map((name) => {
          const Icon = ACTION_ICONS[name]
          return (
            <button key={name} className={`btn ${ACTIONS[name].kind}`} disabled={!!busy} onClick={() => click(name)}>
              {busy === name ? <LoaderCircle className="spin" /> : <Icon />} {ACTIONS[name].label}
            </button>
          )
        })}
      </div>
      {confirm && (
        <Confirm
          title={confirm.title} text={confirm.text} confirmLabel={confirm.label} kind={confirm.kind} icon={confirm.icon}
          onConfirm={() => run(confirm.name)} onClose={() => setConfirm(null)}
        />
      )}
    </div>
  )
}

function Timeline({ items }) {
  let lastCycle = null
  return (
    <ul className="timeline">
      {items.map((h) => {
        const sep = h.cycle !== lastCycle && h.cycle > 0
        lastCycle = h.cycle
        const [Icon, tone] = HISTORY_STYLE[h.action] || [Clock, 'tone-blue']
        return (
          <li key={h.id}>
            {sep && <div className="cycle-sep">{t('{n}-marta yuborish', { n: h.cycle + 1 })}</div>}
            <div className={`t-icon ${tone}`}><Icon /></div>
            <div className="t-who">{h.actor_name} <span className="t-role">· {h.actor_role}</span></div>
            <div className="t-what">{h.action_display}{h.to_stage_display ? ` → ${h.to_stage_display}` : ''}</div>
            <div className="t-time">{fmtDateTime(h.created_at)}</div>
            {h.comment && <div className={`t-comment ${h.action === 'reject' ? 'reject' : ''}`}>{h.comment}</div>}
          </li>
        )
      })}
    </ul>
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

export default function ApplicationDetail() {
  const { id } = useParams()
  const [app, setApp] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)

  const load = useCallback(() => {
    get(`/applications/${id}/`).then(setApp).catch((e) => setError(e.status === 404 ? t('Ariza topilmadi.') : e.message))
  }, [id])
  useEffect(load, [load])

  if (error && !app) return <Alert kind="error">{error}</Alert>
  if (!app) return <Skeletons n={3} />

  const onDone = (updated) => {
    setApp(updated)
    setMsg(t('Amal bajarildi. Ariza holati: {s}', { s: STAGES[updated.stage] }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pdf = async () => {
    setPdfBusy(true)
    try { await openPdf(app.id) } catch (e) { setError(e.message) } finally { setPdfBusy(false) }
  }

  return (
    <>
      <Link to="/arizalar" className="back-link"><ChevronLeft /> {t('Arizalar')}</Link>
      <div className="detail-head">
        <div>
          <h1>{app.type_name} <span className="muted" style={{ fontWeight: 500 }}>#{app.id}</span></h1>
          <div className="row">
            <StatusBadge status={app.status} />
            <span className="muted small">{STAGES[app.stage]}</span>
          </div>
        </div>
        {app.status === 'tasdiqlandi' && (
          <button className="btn primary" onClick={pdf} disabled={pdfBusy}>
            {pdfBusy ? <LoaderCircle className="spin" /> : <Printer />} {t('PDF chop etish')}
          </button>
        )}
      </div>

      {msg && <Alert kind="success" style={{ marginBottom: 16 }}>{msg}</Alert>}
      {error && <Alert kind="error" style={{ marginBottom: 16 }}>{error}</Alert>}
      {app.status !== 'qaytarildi' && <Progress app={app} />}

      <div className="detail-grid">
        <div className="stack">
          {app.allowed_actions.length > 0 && <ActionBox app={app} onDone={onDone} />}
          <div className="card">
            <h2><FileText size={19} /> {t("Ariza ma'lumotlari")}</h2>
            <dl className="info-list">
              {app.reg_number && (
                <Info icon={Hash} label={t('Ariza raqami')}>
                  № {app.reg_number}{app.reg_date ? ` · ${fmtDate(app.reg_date)}` : ''}
                </Info>
              )}
              <Info icon={User} label={t('Xodim')}>{app.author_name}</Info>
              <Info icon={Building2} label={t("Bo'lim")}>{app.department_name || '—'}</Info>
              <Info icon={FileText} label={t('Ariza turi')}>{app.type_name}</Info>
              <Info icon={CalendarDays} label={t('Sana')}>
                {fmtDate(app.start_date)}{app.end_date ? ` — ${fmtDate(app.end_date)}` : ''}
              </Info>
              {app.work_period_start && (
                <Info icon={Briefcase} label={t('Ish davri')}>
                  {fmtDate(app.work_period_start)} — {fmtDate(app.work_period_end)}
                </Info>
              )}
              {app.route && <Info icon={Route} label={t("Yo'nalish")}>{app.route_display}</Info>}
              <Info icon={Clock} label={t('Yuborilgan')}>{fmtDateTime(app.created_at)}</Info>
              {app.approved_at && <Info icon={CheckCheck} label={t('Tasdiqlangan')}>{fmtDateTime(app.approved_at)}</Info>}
            </dl>
          </div>
          {app.body_text ? (
            <div>
              <div className="preview-label"><FileText size={15} /> {t('Hujjat matni')}</div>
              <Letter
                title={app.doc_title}
                number={app.reg_number}
                numberDate={app.reg_date ? fmtDate(app.reg_date) : ''}
                header={app.header_text}
                body={app.body_text}
                extra={app.reason && !app.body_text.includes(app.reason) ? app.reason : ''}
                fio={app.author_raw_name || app.author_name}
                date={fmtDate(app.created_at)}
              />
            </div>
          ) : (
            <div className="card">
              <h2><MessageSquare size={19} /> {t('Sabab')}</h2>
              <div className="reason">{app.reason}</div>
            </div>
          )}
        </div>
        <div className="card">
          <h2><History size={19} /> {t('Tarix')}</h2>
          <Timeline items={app.history} />
        </div>
      </div>
    </>
  )
}
