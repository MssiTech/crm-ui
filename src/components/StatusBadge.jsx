import { STATUSES } from '../labels'
import { t } from '../i18n'

export default function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{STATUSES[status] || status}</span>
}
