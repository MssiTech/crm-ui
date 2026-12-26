import { useEffect, useState } from 'react'
import {
  ArrowRightLeft, BriefcaseBusiness, Check, ChevronLeft, ChevronRight, HeartPulse, LoaderCircle, Search, Stethoscope,
  UserMinus, UserPlus, Users,
} from 'lucide-react'
import { TASK_STATUSES } from '../labels'
import { get, post, qs } from '../api'
import Modal from './Modal'
import { Alert } from './ui'
import { t } from '../i18n'

const GROUP_ICON = { mamuriy: BriefcaseBusiness, bolim_boshligi: Stethoscope, katta_hamshira: HeartPulse }
const personLine = (u) => `${u.position || u.role_display || ''}${u.department_name ? ` · ${u.department_name}` : ''}`

// Xodim tanlash: guruhlar (ma'muriyat / bo'lim boshliqlari / katta hamshiralar) va qidiruv.
// multi — bir nechtasini belgilash (qo'shish), aks holda bittasi (o'tkazish).
// current — hozirgi ijrochi: ro'yxatda ko'rinadi, lekin tanlanmaydi.
export function StaffPicker({ multi, picked, onPick, current, autoFocus = true }) {
  const [groups, setGroups] = useState([])
  const [tab, setTab] = useState('')
  const [members, setMembers] = useState({})
  const [q, setQ] = useState('')
  const [found, setFound] = useState(null)

  useEffect(() => {
    get('/staff/groups/').then((g) => { setGroups(g); setTab((cur) => cur || g[0]?.key || '') }).catch(() => {})
  }, [])
  useEffect(() => {
    if (!tab || members[tab]) return
    get(`/staff/${qs({ group: tab })}`).then((list) => setMembers((m) => ({ ...m, [tab]: list }))).catch(() => {})
  }, [tab, members])
  useEffect(() => {
    if (q.trim().length < 2) return setFound(null)
    const timer = setTimeout(() => get(`/staff/${qs({ search: q.trim() })}`).then(setFound).catch(() => {}), 300)
    return () => clearTimeout(timer)
  }, [q])

  const list = found ?? members[tab]
  const on = (u) => picked.some((p) => p.id === u.id)
  return (
    <div className="aud-block">
      <div className="input-wrap" style={{ marginBottom: 10 }}>
        <Search /><input autoFocus={autoFocus} placeholder={t("Ism, lavozim yoki bo'lim bo'yicha qidiring…")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {found === null && (
        <div className="aud-groups" role="tablist">
          {groups.map((g) => {
            const Icon = GROUP_ICON[g.key] || Users
            return (
              <button type="button" role="tab" key={g.key} aria-selected={tab === g.key}
                className={`aud-group ${tab === g.key ? 'active' : ''}`} onClick={() => setTab(g.key)}>
                <Icon size={18} /><span className="aud-group-name">{g.label}</span><span className="aud-group-n">{g.count}</span>
              </button>
            )
          })}
        </div>
      )}
      <div className="aud-list" style={{ maxHeight: 300 }}>
        {!list ? <div className="muted small aud-empty"><LoaderCircle className="spin" size={14} /> {t('Yuklanmoqda…')}</div>
          : !list.length ? <div className="muted small aud-empty">{t('Topilmadi')}</div>
            : list.map((u) => {
              const cur = u.id === current
              return (
                <label key={u.id} className={`aud-person ${on(u) ? 'on' : ''} ${cur ? 'is-current' : ''}`}>
                  <input type={multi ? 'checkbox' : 'radio'} name="staff-pick" checked={on(u)} disabled={cur}
                    onChange={() => onPick(multi ? (on(u) ? picked.filter((p) => p.id !== u.id) : [...picked, u]) : [u])} />
                  <span className="p-check"><Check /></span>
                  <span className="p-info"><b>{u.full_name || u.username}</b><small>{personLine(u)}</small></span>
                  {cur && <span className="pill amber" style={{ marginLeft: 'auto' }}>{t('Hozirgi ijrochi')}</span>}
                </label>
              )
            })}
      </div>
    </div>
  )
}

// Topshiriqning ijrochilari (o'tkazish / qaytarib olish uchun bittasini tanlash). Qabul qilinganlar ko'rinadi,
// lekin tanlanmaydi — ularni o'zgartirib bo'lmaydi.
// auto — tanlash mumkin bo'lgan ijrochi bittagina bo'lsa, so'ramasdan o'shani tanlaydi (onPick(a, true)).
// onRemove berilsa — har qatorda «Qaytarib olish» tugmasi (o'tkazish oynasidan to'g'ridan-to'g'ri qaytarib olish).
function AssignmentPicker({ task, period, onPick, onRemove, auto }) {
  const [q, setQ] = useState('')
  const [data, setData] = useState(null)
  useEffect(() => {
    setData(null)
    const timer = setTimeout(() => {
      get(`/task-assignments/${qs({ box: 'given', task: task.id, period, search: q.trim(), page_size: 200 })}`)
        .then(setData).catch(() => setData({ results: [], count: 0 }))
    }, q ? 300 : 0)
    return () => clearTimeout(timer)
  }, [task.id, period, q])
  useEffect(() => {
    if (!auto || q || !data) return
    const open = data.results.filter((a) => a.status !== 'qabul_qilindi')
    if (data.count === data.results.length && open.length === 1) onPick(open[0], true)
  }, [auto, q, data]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = data?.results
  return (
    <div className="aud-block">
      <div className="input-wrap" style={{ marginBottom: 10 }}>
        <Search /><input autoFocus placeholder={t('Ijrochini qidirish…')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="aud-list" style={{ maxHeight: 340 }}>
        {!rows ? <div className="muted small aud-empty"><LoaderCircle className="spin" size={14} /> {t('Yuklanmoqda…')}</div>
          : !rows.length ? <div className="muted small aud-empty">{t('Topilmadi')}</div>
            : rows.map((a) => {
              const done = a.status === 'qabul_qilindi'
              const st = TASK_STATUSES[a.status]
              return (
                <div key={a.id} className="pick-row-wrap">
                  <button type="button" className="aud-person pick-row" disabled={done}
                    title={done ? t("Qabul qilingan ijroni o'zgartirib bo'lmaydi") : undefined} onClick={() => onPick(a)}>
                    <span className="p-info">
                      <b>{a.assignee_name}</b>
                      <small>{a.assignee_department || t("Bo'limsiz")}</small>
                    </span>
                    {st && <span className={`pill ${st.cls}`}>{st.label}</span>}
                    {!done && <ChevronRight size={16} className="muted" />}
                  </button>
                  {onRemove && !done && (
                    <button type="button" className="btn sm danger-outline" title={t('Topshiriqni qaytarib olish')}
                      onClick={() => onRemove(a)}>
                      <UserMinus /> <span className="hide-sm">{t('Qaytarib olish')}</span>
                    </button>
                  )}
                </div>
              )
            })}
      </div>
      {data && data.count > rows.length && (
        <div className="muted small" style={{ marginTop: 8 }}>
          {t("Birinchi {n} tasi ko'rsatildi — kerakli ijrochini qidiruv orqali toping.", { n: rows.length })}
        </div>
      )}
    </div>
  )
}

// mode: 'add' — topshiriqqa xodim(lar) qo'shish; 'move' — ijroni boshqa xodimga o'tkazish; 'remove' — qaytarib olish
// assignment berilmasa (tepadagi tugmalardan) — avval ijrochilar ro'yxatidan bittasi tanlanadi.
export default function AssigneeEdit({ task, mode: startMode, assignment: given, period, onDone, onClose }) {
  // o'tkazish oynasidagi ro'yxatdan «Qaytarib olish» bosilsa — rejim 'remove' ga o'tadi
  const [mode, setMode] = useState(startMode)
  const [assignment, setAssignment] = useState(given || null)
  const [single, setSingle] = useState(false) // ijrochi bittagina — avtomatik tanlandi, «Boshqa ijrochi» kerak emas
  const [picked, setPicked] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = assignment?.assignee_name
  const choosing = mode !== 'add' && !assignment

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      if (mode === 'add') {
        const r = await post(`/tasks/${task.id}/add-assignees/`, { users: picked.map((u) => u.id) })
        onDone(r.skipped
          ? t("{n} ta xodim qo'shildi va ularga xabar yuborildi ({m} tasi allaqachon ijrochi edi).", { n: r.added, m: r.skipped })
          : t("{n} ta xodim qo'shildi va ularga xabar yuborildi.", { n: r.added }))
      } else if (mode === 'move') {
        const r = await post(`/tasks/${task.id}/reassign/`, { assignment: assignment.id, user: picked[0].id })
        onDone(t("Topshiriq o'tkazildi: {from} → {to}. Ikkalasiga ham xabar yuborildi.", { from: name, to: r.to }))
      } else {
        await post(`/tasks/${task.id}/remove-assignee/`, { assignment: assignment.id })
        onDone(t("Topshiriq qaytarib olindi: {name}. Xodimga xabar yuborildi.", { name }))
      }
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const recurring = task.recurrence !== 'once'
  const conf = {
    add: [t("Ijrochi qo'shish"), UserPlus, '', t("Qo'shish ({n})", { n: picked.length })],
    move: [t("Boshqa xodimga o'tkazish"), ArrowRightLeft, '', t("O'tkazish")],
    remove: [t('Topshiriqni qaytarib olish'), UserMinus, 'danger', t('Ha, qaytarib olish')],
  }[mode]
  const [title, Icon, tone, label] = conf

  return (
    <Modal title={title} icon={Icon} tone={tone} onClose={onClose} width={mode === 'remove' && !choosing ? (given ? 460 : 560) : 620}>
      {error && <Alert kind="error" style={{ marginBottom: 12 }}>{error}</Alert>}
      {choosing ? (
        <>
          <p className="muted small" style={{ marginTop: 0 }}>
            {mode === 'move'
              ? t("Qaysi ijrochining topshirig'ini boshqa xodimga o'tkazasiz? Ijrochini tanlang.")
              : t("Qaysi ijrochidan topshiriqni qaytarib olasiz? Ijrochini tanlang.")}
          </p>
          <AssignmentPicker task={task} period={period} auto
            onPick={(a, only) => { setAssignment(a); setSingle(!!only); setPicked([]); setError('') }}
            onRemove={mode === 'move' ? (a) => { setMode('remove'); setAssignment(a); setPicked([]); setError('') } : undefined} />
        </>
      ) : mode === 'remove' ? (
        <p className="muted" style={{ marginBottom: 20 }}>
          {t("Xodim: {name}. «{title}» topshirig'i undan qaytarib olinadi: ijrosi, yuborgan hisoboti va shu topshiriq bo'yicha KPI bali o'chadi, unga xabar boradi.", { title: task.title, name })}
          {recurring && ` ${t('Keyingi davrlarda ham unga bormaydi.')}`}
        </p>
      ) : (
        <>
          <p className="muted small" style={{ marginTop: 0 }}>
            {mode === 'move'
              ? t("Ijro tanlangan xodimga o'tadi: muddat o'zgarmaydi, ish yangidan boshlanadi. Hozirgi ijrochiga «bajarish shart emas» xabari boradi.")
              : recurring
                ? t("Tanlangan xodimlar joriy davrdan boshlab topshiriqni oladi va xabar boradi.")
                : t("Tanlangan xodimlarga topshiriq shu muddat bilan yuboriladi va xabar boradi.")}
          </p>
          {mode === 'move' && (
            <div className="move-summary">
              <div className="ms-person">
                <small>{t('Hozirgi ijrochi')}</small>
                <b>{name}</b>
                <span className="muted small">{assignment.assignee_department || t("Bo'limsiz")}</span>
              </div>
              <ArrowRightLeft className="ms-arrow" />
              <div className={`ms-person ${picked[0] ? 'on' : 'empty'}`}>
                <small>{t('Yangi ijrochi')}</small>
                {picked[0]
                  ? <><b>{picked[0].full_name || picked[0].username}</b><span className="muted small">{personLine(picked[0])}</span></>
                  : <span className="muted small">{t("Quyidagi ro'yxatdan tanlang")}</span>}
              </div>
            </div>
          )}
          <StaffPicker multi={mode === 'add'} picked={picked} onPick={setPicked} current={assignment?.assignee} />
        </>
      )}
      <div className="modal-foot" style={{ marginTop: 16 }}>
        {!given && !choosing && !single && (
          <button className="btn" style={{ marginRight: 'auto' }} onClick={() => { setAssignment(null); setMode(startMode); setError('') }}>
            <ChevronLeft /> {t('Boshqa ijrochi')}
          </button>
        )}
        <button className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
        {!choosing && (
          <button className={`btn ${tone || 'primary'}`} disabled={busy || (mode !== 'remove' && !picked.length)} onClick={submit}>
            {busy ? <LoaderCircle className="spin" /> : <Icon />} {label}
          </button>
        )}
      </div>
    </Modal>
  )
}
