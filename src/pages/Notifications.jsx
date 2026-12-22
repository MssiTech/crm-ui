import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BellOff, CheckCheck, CircleCheck, CircleX, ClipboardList, FileText, Headset, LoaderCircle, Undo2 } from 'lucide-react'
import { get, patch, post } from '../api'
import { Empty, Skeletons } from '../components/ui'
import { fmtDateTime } from '../labels'
import { t } from '../i18n'

const changed = () => window.dispatchEvent(new Event('notifications-changed'))

// Xabar turi va matniga qarab ikonka
function style(msg, kind) {
  if (kind === 'task') return [ClipboardList, msg.includes('qaytarildi') ? 'tone-red' : msg.includes('qabul qilindi') ? 'tone-green' : 'tone-violet']
  if (kind === 'ticket') return [Headset, msg.includes('hal qilindi') || msg.includes('yopildi') ? 'tone-green' : msg.includes('qayta ochildi') ? 'tone-red' : 'tone-blue']
  if (msg.includes('tasdiqlandi')) return [CircleCheck, 'tone-green']
  if (msg.includes('qaytarildi')) return [CircleX, 'tone-red']
  if (msg.includes('rad etildi')) return [Undo2, 'tone-amber']
  return [FileText, 'tone-teal']
}

export default function Notifications() {
  const nav = useNavigate()
  const [items, setItems] = useState(null)
  const [next, setNext] = useState(null)
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    setLoadingMore(true)
    get(`/notifications/?page=${page}`).then((d) => {
      setItems((prev) => (page === 1 ? d.results : [...(prev || []), ...d.results]))
      setNext(d.next)
      setLoadingMore(false)
    })
  }, [page])

  const open = async (n) => {
    if (!n.is_read) {
      await patch(`/notifications/${n.id}/`, { is_read: true })
      changed()
    }
    if (n.url) nav(n.url)
    else setItems(items.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)))
  }

  const readAll = async () => {
    await post('/notifications/mark-all-read/')
    setItems(items.map((x) => ({ ...x, is_read: true })))
    changed()
  }

  const unread = items?.filter((n) => !n.is_read).length || 0

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Bildirishnomalar')}</h1>
          <div className="sub">{unread ? t("{n} ta o'qilmagan", { n: unread }) : t("Hammasi o'qilgan")}</div>
        </div>
        {unread > 0 && <button className="btn soft" onClick={readAll}><CheckCheck /> {t("Hammasini o'qilgan qilish")}</button>}
      </div>
      {!items ? (
        <Skeletons />
      ) : !items.length ? (
        <div className="card"><Empty icon={BellOff} title={t("Bildirishnomalar yo'q")}>{t("Arizalar bo'yicha yangiliklar shu yerda paydo bo'ladi")}</Empty></div>
      ) : (
        <>
          <div className="card flush notif-list">
            {items.map((n) => {
              const [Icon, tone] = style(n.message_uz || n.message, n.kind)
              return (
                <div key={n.id} className={`notif ${n.is_read ? '' : 'unread'}`} onClick={() => open(n)}>
                  <div className={`n-icon ${tone}`}><Icon /></div>
                  <div className="msg">
                    <div className="n-text">{n.message}</div>
                    <div className="n-time">{fmtDateTime(n.created_at)}</div>
                  </div>
                  {!n.is_read && <span className="n-dot" />}
                </div>
              )
            })}
          </div>
          {next && (
            <div className="pager">
              <button className="btn" disabled={loadingMore} onClick={() => setPage(page + 1)}>
                {loadingMore && <LoaderCircle className="spin" />} {t("Yana ko'rsatish")}
              </button>
            </div>
          )}
        </>
      )}
    </>
  )
}
