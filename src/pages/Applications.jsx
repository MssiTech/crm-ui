import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, FilePlus, FileText, Inbox, Layers, Search } from 'lucide-react'
import { get, qs } from '../api'
import AppList from '../components/AppList'
import { STATUSES } from '../labels'
import { t } from '../i18n'

const TABS = [
  ['inbox', "Ko'rib chiqish", Inbox],
  ['mine', 'Mening arizalarim', FileText],
  ['all', 'Barchasi', Layers],
]

export default function Applications() {
  const [params, setParams] = useSearchParams()
  const box = params.get('box') || 'inbox'
  const status = params.get('status') || ''
  const type = params.get('type') || ''
  const page = Number(params.get('page') || 1)
  const [search, setSearch] = useState(params.get('search') || '')
  const [data, setData] = useState(null)
  const [types, setTypes] = useState([])

  useEffect(() => { get('/application-types/?page_size=200').then((d) => setTypes(d.results)) }, [])

  useEffect(() => {
    setData(null)
    const q = qs({ box: box === 'all' ? '' : box, status, type, page, search: params.get('search') })
    get(`/applications/${q}`).then(setData)
  }, [box, status, type, page, params])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries({ page: '', ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next)
  }

  // Qidiruvni yozish to'xtagandan keyin qo'llash
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== (params.get('search') || '')) update({ search })
    }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const pages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Arizalar')}</h1>
          <div className="sub">{data ? t('Jami: {n} ta', { n: data.count }) : t('Yuklanmoqda…')}</div>
        </div>
        <Link className="btn primary hide-mobile" to="/arizalar/yangi"><FilePlus /> {t('Yangi ariza')}</Link>
      </div>
      <div className="tabs">
        {TABS.map(([k, label, Icon]) => (
          <button key={k} className={box === k ? 'active' : ''} onClick={() => update({ box: k })}><Icon />{t(label)}</button>
        ))}
      </div>
      <div className="filters">
        <div className="input-wrap">
          <Search />
          <input placeholder={t('Qidirish: ism, sabab…')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">{t('Barcha holatlar')}</option>
          {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={type} onChange={(e) => update({ type: e.target.value })}>
          <option value="">{t('Barcha turlar')}</option>
          {types.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>

      <AppList items={data?.results} />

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
