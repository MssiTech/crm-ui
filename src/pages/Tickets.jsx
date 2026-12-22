import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BarChart3, ChevronLeft, ChevronRight, Headset, Inbox, Layers, MessageSquarePlus, Search, Sparkles, Wrench } from 'lucide-react'
import { get, qs } from '../api'
import { useAuth } from '../auth'
import TicketList from '../components/TicketList'
import { isAkt, TICKET_STATUSES } from '../labels'
import { t } from '../i18n'

export default function Tickets() {
  const { user } = useAuth()
  const akt = isAkt(user)
  const seesAll = akt || ['admin', 'bosh_vrach'].includes(user.role)
  const [params, setParams] = useSearchParams()
  const box = params.get('box') || (akt ? 'new' : 'mine')
  const status = params.get('status') || ''
  const category = params.get('category') || ''
  const page = Number(params.get('page') || 1)
  const [search, setSearch] = useState(params.get('search') || '')
  const [data, setData] = useState(null)
  const [cats, setCats] = useState([])
  const [stats, setStats] = useState({})

  useEffect(() => {
    get('/tickets/categories/').then(setCats)
    get('/tickets/stats/').then(setStats)
  }, [])

  useEffect(() => {
    setData(null)
    get(`/tickets/${qs({ box, status, category, page, search: params.get('search') })}`).then(setData)
  }, [box, status, category, page, params])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries({ page: '', ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next)
  }

  useEffect(() => {
    const timer = setTimeout(() => { if (search !== (params.get('search') || '')) update({ search }) }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const tabs = [
    ...(akt ? [['new', t('Yangi'), Sparkles, stats.new], ['assigned', t('Mening ishlarim'), Wrench, stats.assigned_active]] : []),
    ['mine', t('Mening murojaatlarim'), Inbox, stats.mine_to_confirm],
    ...(seesAll ? [['all', t('Barchasi'), Layers]] : []),
  ]
  const pages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('AKT murojaatlari')}</h1>
          <div className="sub">{t('Internet, kompyuter, printer va boshqa texnik muammolar')}</div>
        </div>
        <div className="btn-group">
          {(akt || user.role === 'bosh_vrach') && <Link className="btn" to="/murojaatlar/hisobot"><BarChart3 /> {t('Hisobot')}</Link>}
          <Link className="btn primary" to="/murojaatlar/yangi"><MessageSquarePlus /> {t('Murojaat yuborish')}</Link>
        </div>
      </div>
      {tabs.length > 1 && (
        <div className="tabs">
          {tabs.map(([k, label, Icon, n]) => (
            <button key={k} className={box === k ? 'active' : ''} onClick={() => update({ box: k })}>
              <Icon />{label}{n > 0 && <span className="tab-count">{n}</span>}
            </button>
          ))}
        </div>
      )}
      <div className="filters">
        <div className="input-wrap">
          <Search />
          <input placeholder={t('Qidirish: muammo, xona, ism…')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">{t('Barcha holatlar')}</option>
          {Object.entries(TICKET_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">{t('Barcha turlar')}</option>
          {cats.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
        </select>
      </div>

      <TicketList
        items={data?.results}
        empty={box === 'new' ? t("Yangi murojaat yo'q") : t("Murojaatlar yo'q")}
        emptyHint={box === 'new' ? t('Hamma murojaatlar olingan 👍') : box === 'mine' ? (
          <Link to="/murojaatlar/yangi" className="btn soft sm" style={{ marginTop: 12 }}><Headset /> {t('Murojaat yuborish')}</Link>
        ) : null}
      />

      {data && pages > 1 && (
        <div className="pager">
          <button className="btn sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}><ChevronLeft /> {t('Oldingi')}</button>
          <span className="muted small">{page} / {pages}</span>
          <button className="btn sm" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>{t('Keyingi')} <ChevronRight /></button>
        </div>
      )}
    </>
  )
}
