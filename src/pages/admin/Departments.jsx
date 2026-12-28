import { Building2 } from 'lucide-react'
import SimpleCrud from './SimpleCrud'
import { t } from '../../i18n'

export default function Departments() {
  return (
    <SimpleCrud
      title="Bo'limlar"
      subtitle="Kasalxona bo'limlari"
      icon={Building2}
      endpoint="/departments/"
      defaults={{ name: '', is_active: true }}
      fields={[
        { key: 'name', label: 'Nomi', required: true },
        { key: 'is_active', label: 'Faol', type: 'checkbox' },
      ]}
      columns={[
        { key: 'name', label: 'Nomi', primary: true, render: (d) => <b>{d.title || d.name}</b> },
        { key: 'is_active', label: 'Holati', render: (d) => <span className={`tag ${d.is_active ? 'on' : 'off'}`}>{d.is_active ? t('Faol') : t('Nofaol')}</span> },
      ]}
    />
  )
}
