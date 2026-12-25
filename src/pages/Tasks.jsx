import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlarmClock, Archive, CheckCheck, ClipboardCheck, ClipboardList, ClipboardPlus, FileUp, FileWarning, Inbox, Layers,
  Repeat, RotateCcw, Search, Send, Sparkles,
} from 'lucide-react'
import Pager from '../components/Pager'
import { get, qs } from '../api'
import { useAuth } from '../auth'
import TaskList from '../components/TaskList'
import GivenTaskList from '../components/GivenTaskList'
import ExplainRequest, { explainDoneText } from '../components/ExplainRequest'
import { Alert } from '../components/ui'
import { canImportTasks, PRIORITIES, RECURRENCES } from '../labels'
import { t } from '../i18n'

export default function Tasks() {
  const { user } = useAuth()
  const leader = user.can_assign_tasks
  const importer = canImportTasks(user) // kotiba: faqat fayldan (AI) topshiriq yuklaydi
  const [params, setParams] = useSearchParams()
  const onlyGiven = !user.receives_tasks // Bosh vrach: faqat topshiriq beradi
  const box = onlyGiven ? 'given' : (params.get('box') || 'mine')
  const priority = params.get('priority') || ''
  const recurrence = params.get('recurrence') || '' // once | daily | weekly | monthly
  const state = params.get('state') || '' // holat tablari: new | returned | review | overdue | archive
  const page = Number(params.get('page') || 1)
  const [search, setSearch] = useState(params.get('search') || '')
  const [data, setData] = useState(null)
  const [counts, setCounts] = useState(null)
  const [explain, setExplain] = useState(false)
  const [explainMsg, setExplainMsg] = useState('')

  useEffect(() => {
    setData(null)
    if (box === 'given') get(`/tasks/${qs({ state, recurrence, priority, page, search: params.get('search') })}`).then(setData)
    else get(`/task-assignments/${qs({ box, state, recurrence, priority, page, search: params.get('search') })}`).then(setData)
  }, [box, priority, state, recurrence, page, params])
  useEffect(() => {
    setCounts(null)
    get(`${box === 'given' ? '/tasks/state-counts/' : '/task-assignments/state-counts/'}${qs({ recurrence })}`).then(setCounts).catch(() => {})
  }, [box, recurrence])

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
  const states = box === 'given' ? [
    ['', t('Barchasi'), Layers, counts?.all, false],
    ['new', t('Yangi'), Sparkles, counts?.new, false],
    ['review', t('Tekshirilishi kerak'), ClipboardCheck, counts?.review, true],
    ['overdue', t("Muddati o'tgan"), AlarmClock, counts?.overdue, true],
    ['archive', t('Arxiv'), Archive, counts?.archive, false],
  ] : [
    ['', t('Barchasi'), Layers, counts?.all, false],
    ['new', t('Yangi'), Sparkles, counts?.new, true],
    ['returned', t('Qaytarilgan'), RotateCcw, counts?.returned, true],
    ['review', t('Tekshiruvda'), ClipboardCheck, counts?.review, false],
    ['overdue', t("Muddati o'tgan"), AlarmClock, counts?.overdue, true],
    ['archive', t('Arxiv'), CheckCheck, counts?.archive, false],
  ]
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
            <button key={k} className={box === k ? 'active' : ''} onClick={() => update({ box: k, state: '', recurrence: '' })}><Icon />{label}</button>
          ))}
        </div>
      )}
      <div className="segmented rec-pick" role="group" aria-label={t('Takrorlanishi')}>
        {[['', t('Hammasi')], ...Object.entries(RECURRENCES)].map(([k, label]) => (
          <button key={k || 'all'} type="button" className={recurrence === k ? 'on' : ''} onClick={() => update({ recurrence: k })}>
            {k && <Repeat size={14} />}{label}
          </button>
        ))}
      </div>
      <div className="tabs state-tabs">
        {states.map(([k, label, Icon, n, alert]) => (
          <button key={k || 'all'} className={state === k ? 'active' : ''} onClick={() => update({ state: k })}>
            <Icon />{label}{n > 0 && <span className={`tab-count ${alert ? '' : 'soft'}`}>{n}</span>}
          </button>
        ))}
      </div>
      {box === 'given' && leader && state === 'review' && counts?.review > 0 && (
        <div className="card review-cta">
          <ClipboardCheck size={18} />
          <span>{t('Hisobotlarni bitta sahifada ko\'rib, darhol qabul qiling yoki qaytaring.')}</span>
          <Link className="btn primary sm" to="/topshiriqlar/tekshirish">{t('Tekshirishni boshlash')}</Link>
        </div>
      )}
      {box === 'given' && (leader || user.role === 'admin') && state === 'overdue' && counts?.overdue > 0 && (
        <div className="card review-cta explain-cta">
          <FileWarning size={18} />
          <span>{t("Muddati o'tgan va hisobot yubormagan ijrochilardan tushuntirish xati so'rang — ularga sayt va Telegram orqali ogohlantirish boradi.")}</span>
          <button className="btn danger sm" onClick={() => { setExplainMsg(''); setExplain(true) }}>{t("Tushuntirish xati so'rash")}</button>
        </div>
      )}
      {explainMsg && <Alert kind="success" style={{ marginBottom: 12 }}>{explainMsg}</Alert>}
      <div className="filters four">
        <div className="input-wrap">
          <Search />
          <input placeholder={t('Qidirish: sarlavha, ijrochi…')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={priority} onChange={(e) => update({ priority: e.target.value })}>
          <option value="">{t('Har qanday muhimlik')}</option>
          {Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {box === 'given' ? <GivenTaskList items={data?.results} filtered={!!(state || priority || params.get('search'))} /> : <TaskList
        items={data?.results}
        showAssignee={box === 'given'}
        empty={state || priority || params.get('search') ? t("Bu bo'limda topshiriq yo'q") : t('Sizga topshiriq berilmagan')}
        emptyHint={box === 'given' ? <Link to="/topshiriqlar/yangi" className="btn soft sm" style={{ marginTop: 12 }}><ClipboardList /> {t('Topshiriq berish')}</Link> : null}
      />}

      {explain && (
        <ExplainRequest
          list={{ recurrence, priority, search: params.get('search') }}
          endpoint="/tasks/explain-request/" body={{ recurrence, priority }} showTask exact={!!params.get('search')}
          onClose={() => setExplain(false)}
          onDone={(r) => { setExplain(false); setExplainMsg(explainDoneText(r)) }} />
      )}
      {data && <Pager page={page} pages={pages} total={data.count} onChange={(p) => update({ page: p })} />}
    </>
  )
}
