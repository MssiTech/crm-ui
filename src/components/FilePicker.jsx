import { useRef } from 'react'
import { Paperclip, X } from 'lucide-react'
import { t } from '../i18n'

export function sizeText(n) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export default function FilePicker({ files, onChange, accept, multiple = true, label }) {
  const ref = useRef()
  const add = (e) => {
    const picked = Array.from(e.target.files || [])
    onChange(multiple ? [...files, ...picked] : picked.slice(0, 1))
    e.target.value = ''
  }
  return (
    <div className="file-picker">
      <input ref={ref} type="file" hidden multiple={multiple} accept={accept} onChange={add} />
      <button type="button" className="btn soft sm" onClick={() => ref.current.click()}><Paperclip /> {label || t('Fayl biriktirish')}</button>
      {files.length > 0 && (
        <ul className="file-list">
          {files.map((f, i) => (
            <li key={i}>
              <Paperclip size={14} />
              <span className="fname">{f.name}</span>
              <span className="muted small">{sizeText(f.size)}</span>
              <button type="button" className="btn ghost sm icon" aria-label={t('Olib tashlash')}
                onClick={() => onChange(files.filter((_, j) => j !== i))}><X /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
