import { useEffect } from 'react'
import { X } from 'lucide-react'
import { t } from '../i18n'

export default function Modal({ title, icon: Icon, onClose, children, width, tone = '' }) {
  // Esc bilan yopish
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="card modal" style={width ? { maxWidth: width } : undefined} onMouseDown={(e) => e.stopPropagation()}>
        <div className={`modal-head ${tone}`}>
          <h2>{Icon && <Icon size={19} />}{title}</h2>
          <button className="btn ghost sm icon" onClick={onClose} aria-label={t('Yopish')}><X /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Confirm({ title, text, confirmLabel, kind = 'primary', icon, onConfirm, onClose }) {
  return (
    <Modal title={title} icon={icon} onClose={onClose} width={440} tone={kind}>
      <p className="muted" style={{ marginBottom: 20 }}>{text}</p>
      <div className="modal-foot">
        <button className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
        <button className={`btn ${kind}`} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  )
}
