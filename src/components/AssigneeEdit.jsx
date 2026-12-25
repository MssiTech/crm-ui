import { useEffect, useState } from 'react'
import {
  ArrowRightLeft, BriefcaseBusiness, Check, HeartPulse, LoaderCircle, Search, Stethoscope, UserMinus, UserPlus, Users,
} from 'lucide-react'
import { get, post, qs } from '../api'
import Modal from './Modal'
import { Alert } from './ui'
import { t } from '../i18n'

const GROUP_ICON = { mamuriy: BriefcaseBusiness, bolim_boshligi: Stethoscope, katta_hamshira: HeartPulse }
const personLine = (u) => `${u.position || u.role_display || ''}${u.department_name ? ` · ${u.department_name}` : ''}`

// Xodim tanlash: guruhlar (ma'muriyat / bo'lim boshliqlari / katta hamshiralar) va qidiruv.
// multi — bir nechtasini belgilash (qo'shish), aks holda bittasi (o'tkazish).
function StaffPicker({ multi, picked, onPick, skip }) {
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

  const list = (found ?? members[tab])?.filter((u) => u.id !== skip)
  const on = (u) => picked.some((p) => p.id === u.id)
  return (
    <div className="aud-block">
      <div className="input-wrap" style={{ marginBottom: 10 }}>
        <Search /><input autoFocus placeholder={t("Ism, lavozim yoki bo'lim bo'yicha qidiring…")} value={q} onChange={(e) => setQ(e.target.value)} />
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
            : list.map((u) => (
              <label key={u.id} className={`aud-person ${on(u) ? 'on' : ''}`}>
                <input type={multi ? 'checkbox' : 'radio'} name="staff-pick" checked={on(u)}
                  onChange={() => onPick(multi ? (on(u) ? picked.filter((p) => p.id !== u.id) : [...picked, u]) : [u])} />
                <span className="p-check"><Check /></span>
                <span className="p-info"><b>{u.full_name || u.username}</b><small>{personLine(u)}</small></span>
              </label>
            ))}
      </div>
    </div>
  )
}

// mode: 'add' — topshiriqqa xodim(lar) qo'shish; 'move' — ijroni boshqa xodimga o'tkazish; 'remove' — qaytarib olish
export default function AssigneeEdit({ task, mode, assignment, onDone, onClose }) {
  const [picked, setPicked] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = assignment?.assignee_name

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
    <Modal title={title} icon={Icon} tone={tone} onClose={onClose} width={mode === 'remove' ? 460 : 620}>
      {error && <Alert kind="error" style={{ marginBottom: 12 }}>{error}</Alert>}
      {mode === 'remove' ? (
        <p className="muted" style={{ marginBottom: 20 }}>
          {t("Xodim: {name}. «{title}» topshirig'i undan qaytarib olinadi: ijrosi, yuborgan hisoboti va shu topshiriq bo'yicha KPI bali o'chadi, unga xabar boradi.", { title: task.title, name })}
          {recurring && ` ${t('Keyingi davrlarda ham unga bormaydi.')}`}
        </p>
      ) : (
        <>
          <p className="muted small" style={{ marginTop: 0 }}>
            {mode === 'move'
              ? t("Hozirgi ijrochi: {name}. Ijro tanlangan xodimga o'tadi: muddat o'zgarmaydi, ish yangidan boshlanadi. Hozirgi ijrochiga «bajarish shart emas» xabari boradi.", { name })
              : recurring
                ? t("Tanlangan xodimlar joriy davrdan boshlab topshiriqni oladi va xabar boradi.")
                : t("Tanlangan xodimlarga topshiriq shu muddat bilan yuboriladi va xabar boradi.")}
          </p>
          <StaffPicker multi={mode === 'add'} picked={picked} onPick={setPicked} skip={assignment?.assignee} />
        </>
      )}
      <div className="modal-foot" style={{ marginTop: 16 }}>
        <button className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
        <button className={`btn ${tone || 'primary'}`} disabled={busy || (mode !== 'remove' && !picked.length)} onClick={submit}>
          {busy ? <LoaderCircle className="spin" /> : <Icon />} {label}
        </button>
      </div>
    </Modal>
  )
}
