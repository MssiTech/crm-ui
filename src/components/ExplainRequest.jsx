import { useEffect, useState } from 'react'
import { FileWarning, LoaderCircle } from 'lucide-react'
import { get, post, qs } from '../api'
import Modal from './Modal'
import { Alert, Skeletons } from './ui'
import { fmtDateTime } from '../labels'
import { t } from '../i18n'

export const explainDoneText = (r) => {
  if (!r.sent) return t("Hammasiga oxirgi 12 soatda yuborilgan edi — qayta yuborilmadi.")
  return t('{n} ta xodimga tushuntirish xati haqida ogohlantirish yuborildi.', { n: r.people ?? r.sent })
    + (r.skipped ? ' ' + t("{n} tasiga oxirgi 12 soatda yuborilgan edi — qayta yuborilmadi.", { n: r.skipped }) : '')
}

/**
 * Muddati o'tgan (hisobot yubormagan) ijrochilardan tushuntirish xati so'rash: sayt + Telegram xabari.
 *   list     — ro'yxat filtri (/task-assignments/?box=given&state=overdue&…)
 *   endpoint — yuborish manzili; body — har doim qo'shiladigan maydonlar
 *   showTask — har qatorda topshiriq nomini ham ko'rsatish (bir nechta topshiriq bo'yicha)
 *   exact    — «Hammasi» tanlansa ham ids yuborish (ro'yxat filtri serverdagidan tor bo'lsa)
 */
export default function ExplainRequest({ list, endpoint, body = {}, showTask = false, exact = false, onDone, onClose }) {
  const [items, setItems] = useState(null)
  const [total, setTotal] = useState(0)
  const [picked, setPicked] = useState(new Set())
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const listKey = JSON.stringify(list)

  useEffect(() => {
    get(`/task-assignments/${qs({ box: 'given', state: 'overdue', page_size: 200, ...JSON.parse(listKey) })}`)
      .then((d) => { setItems(d.results); setTotal(d.count); setPicked(new Set(d.results.map((a) => a.id))) })
      .catch((e) => setError(e.message))
  }, [listKey])

  const all = !!items && items.length > 0 && picked.size === items.length
  const sendAll = all && !exact // ro'yxatga sig'maganlar (200 dan ortig'i) ham qamraladi
  const n = sendAll ? total : picked.size
  const toggle = (id) => setPicked((p) => { const x = new Set(p); if (x.has(id)) x.delete(id); else x.add(id); return x })
  const send = async () => {
    setBusy(true)
    setError('')
    try {
      onDone(await post(endpoint, { ...body, comment: comment.trim(), ...(sendAll ? {} : { ids: [...picked] }) }))
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={t("Tushuntirish xati so'rash")} icon={FileWarning} onClose={onClose} width={600} tone="danger">
      <p className="muted small" style={{ marginBottom: 12 }}>
        {t("Muddati o'tgan va hisobot yubormagan ijrochilarga sayt va Telegram orqali ogohlantirish boradi: tushuntirish xati yozib topshirish so'raladi. So'rov ijro tarixida ham qoladi.")}
      </p>
      {error && <Alert kind="error" style={{ marginBottom: 12 }}>{error}</Alert>}
      {!items ? <Skeletons n={2} /> : items.length === 0 ? (
        <p className="muted">{t("Muddati o'tgan ijrochi yo'q.")}</p>
      ) : (
        <>
          <label className="explain-all">
            <input type="checkbox" checked={all} onChange={() => setPicked(all ? new Set() : new Set(items.map((a) => a.id)))} />
            <b>{t('Hammasi')}</b> <span className="muted">({total})</span>
          </label>
          <div className="aud-list explain-list">
            {items.map((a) => (
              <label key={a.id} className="explain-row">
                <input type="checkbox" checked={picked.has(a.id)} onChange={() => toggle(a.id)} />
                <span className="explain-name">
                  <b>{a.assignee_name}</b>
                  {showTask
                    ? <small className="muted">{a.task.title}</small>
                    : a.assignee_department && <small className="muted">{a.assignee_department}</small>}
                </span>
                <small className="text-danger">{fmtDateTime(a.due_at)}</small>
              </label>
            ))}
          </div>
          {total > items.length && (
            <p className="muted small" style={{ marginTop: 6 }}>
              {exact ? t("Ro'yxatda birinchi {n} tasi ko'rsatilgan.", { n: items.length })
                : t("Ro'yxatda birinchi {n} tasi ko'rsatilgan; «Hammasi» tanlansa, barchasiga yuboriladi.", { n: items.length })}
            </p>
          )}
          {showTask && <p className="muted small" style={{ marginTop: 6 }}>{t("Bir xodimning bir nechta topshirig'i bo'lsa, unga bitta umumiy xabar boradi.")}</p>}
        </>
      )}
      <label className="field" style={{ marginTop: 14 }}>
        <span>{t('Izoh (ixtiyoriy)')}</span>
        <textarea rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)}
          placeholder={t("Masalan: ertaga soat 10:00 gacha kadrlar bo'limiga topshiring")} />
      </label>
      <p className="muted small" style={{ margin: '4px 0 16px' }}>{t("Oxirgi 12 soatda so'ralgan xodimlarga qayta yuborilmaydi.")}</p>
      <div className="modal-foot">
        <button className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
        <button className="btn danger" disabled={busy || !items || n === 0} onClick={send}>
          {busy ? <LoaderCircle className="spin" /> : <FileWarning />} {t('Yuborish')} ({n})
        </button>
      </div>
    </Modal>
  )
}
