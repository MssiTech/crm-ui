import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'

const ALERT_ICONS = { error: CircleAlert, success: CircleCheck, warning: TriangleAlert, info: Info }

export function Alert({ kind = 'info', children, style }) {
  const Icon = ALERT_ICONS[kind]
  return <div className={`alert ${kind}`} style={style}><Icon /><div>{children}</div></div>
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="empty">
      {Icon && <div className="empty-icon"><Icon /></div>}
      {title && <b>{title}</b>}
      {children}
    </div>
  )
}

export function Skeletons({ n = 3 }) {
  return <div className="stack" style={{ gap: 10 }}>{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" />)}</div>
}
