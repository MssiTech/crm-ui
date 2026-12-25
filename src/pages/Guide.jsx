import { BookOpen, ClipboardList, FileWarning, Gauge, Info, Lightbulb, Scale, Send, TriangleAlert } from 'lucide-react'
import { useLang } from '../i18n'
import CONTENT from '../guideContent'

const ICONS = { bot: Send, tasks: ClipboardList, criteria: Scale, kpi: Gauge, explain: FileWarning, tips: Lightbulb }

function Block({ b }) {
  if (b.h) return <h3>{b.h}</h3>
  if (b.p) return <p>{b.p}</p>
  if (b.list) return <ul className="guide-list">{b.list.map((x, i) => <li key={i}>{x}</li>)}</ul>
  if (b.steps) return <ol className="guide-steps">{b.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
  if (b.note) {
    const Icon = b.tone === 'warn' ? TriangleAlert : Info
    return <div className={`guide-note ${b.tone || 'info'}`}><Icon size={16} /><span>{b.note}</span></div>
  }
  if (b.table) {
    return (
      <div className="table-wrap guide-table">
        <table>
          <thead><tr>{b.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {b.table.rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.table.head[j]}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  return null
}

// Xodimlar uchun qo'llanma: Telegram bot, topshiriq va hisobot, baholash mezonlari, KPI, tushuntirish xatlari
export default function Guide() {
  const { lang } = useLang()
  const c = CONTENT[lang] || CONTENT.uz
  const go = (id) => document.getElementById(`guide-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      <div className="page-head">
        <div>
          <h1><BookOpen size={24} style={{ verticalAlign: -4, marginRight: 8 }} />{c.title}</h1>
          <div className="sub">{c.sub}</div>
        </div>
      </div>
      <nav className="guide-toc card" aria-label={c.toc}>
        <b>{c.toc}</b>
        <div className="guide-toc-list">
          {c.sections.map((s, i) => {
            const Icon = ICONS[s.id] || BookOpen
            return (
              <button key={s.id} type="button" className="btn soft sm" onClick={() => go(s.id)}>
                <Icon /> {i + 1}. {s.title}
              </button>
            )
          })}
        </div>
      </nav>
      <div className="stack guide">
        {c.sections.map((s, i) => {
          const Icon = ICONS[s.id] || BookOpen
          return (
            <section key={s.id} id={`guide-${s.id}`} className="card guide-section">
              <h2><span className="guide-icon"><Icon size={18} /></span> {i + 1}. {s.title}</h2>
              <div className="guide-body">{s.blocks.map((b, j) => <Block key={j} b={b} />)}</div>
            </section>
          )
        })}
      </div>
    </>
  )
}
