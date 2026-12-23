import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ClipboardList, ClipboardPlus, FileUp, Inbox, Search, Send } from 'lucide-react'
import { get, qs } from '../api'
import { useAuth } from '../auth'
import TaskList from '../components/TaskList'
import GivenTaskList from '../components/GivenTaskList'
import { canImportTasks, PRIORITIES, TASK_STATUSES } from '../labels'
import { t } from '../i18n'

export default function Tasks() {
  const { user } = useAuth()
  const leader = user.can_assign_tasks
  const importer = canImportTasks(user) // kotiba: faqat fayldan (AI) topshiriq yuklaydi
  const [params, setParams] = useSearchParams()
  const onlyGiven = !user.receives_tasks // Bosh vrach: faqat topshiriq beradi
  const box = onlyGiven ? 'given' : (params.get('box') || 'mine')
  const status = params.get('status') || ''
  const priority = params.get('priority') || ''
  const overdue = params.get('overdue') || ''
  const page = Number(params.get('page') || 1)
  const [search, setSearch] = useState(params.get('search') || '')
  const [data, setData] = useState(null)

  useEffect(() => {
    setData(null)
    if (box === 'given') get(`/tasks/${qs({ priority, page, search: params.get('search') })}`).then(setData)
    else get(`/task-assignments/${qs({ box, status, priority, overdue, page, search: params.get('search') })}`).then(setData)
  }, [box, status, priority, overdue, page, params])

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

  const pages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1
  const tabs = onlyGiven ? [] : [['mine', t('Menga berilgan'), Inbox], ...(leader || importer ? [['given', t('Men bergan'), Send]] : [])]

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Topshiriqlar')}</h1>
          <div className="sub">{data ? t('Jami: {n} ta', { n: data.count }) : t('Yuklanmoqda…')}</div>
        </div>
        {(leader || importer) && (
          <div className="btn-group">
            {importer && <Link className={`btn ${leader ? 'soft' : 'primary'}`} to="/topshiriqlar/fayldan"><FileUp /> {leader ? t('Fayldan') : t('Fayldan topshiriq yuklash (AI)')}</Link>}
            {leader && <Link className="btn primary" to="/topshiriqlar/yangi"><ClipboardPlus /> {t('Topshiriq berish')}</Link>}
          </div>
        )}
      </div>
      {tabs.length > 1 && (
        <div className="tabs">
          {tabs.map(([k, label, Icon]) => (
            <button key={k} className={box === k ? 'active' : ''} onClick={() => update({ box: k })}><Icon />{label}</button>
          ))}
        </div>
      )}
      <div className="filters four">
        <div className="input-wrap">
          <Search />
          <input placeholder={t('Qidirish: sarlavha, ijrochi…')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {box !== 'given' && <select value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">{t('Barcha holatlar')}</option>
          {Object.entries(TASK_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>}
        <select value={priority} onChange={(e) => update({ priority: e.target.value })}>
          <option value="">{t('Har qanday muhimlik')}</option>
          {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        {box !== 'given' && <label className="check filter-check">
          <input type="checkbox" checked={!!overdue} onChange={(e) => update({ overdue: e.target.checked ? '1' : '' })} />
          {t("Muddati o'tganlar")}
        </label>}
      </div>

      {box === 'given' ? <GivenTaskList items={data?.results} /> : <TaskList
        items={data?.results}
        showAssignee={box === 'given'}
        empty={box === 'given' ? t('Siz hali topshiriq bermagansiz') : t('Sizga topshiriq berilmagan')}
        emptyHint={box === 'given' ? <Link to="/topshiriqlar/yangi" className="btn soft sm" style={{ marginTop: 12 }}><ClipboardList /> {t('Topshiriq berish')}</Link> : null}
      />}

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
