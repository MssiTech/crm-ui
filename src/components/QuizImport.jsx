// Admin: kundalik test savollarini Excel'dan yuklash. Avval tekshiruv natijasi ko'rsatiladi, keyin tasdiqlanadi.
import { useState } from 'react'
import { CheckCircle2, Download, FileSpreadsheet, LoaderCircle, Upload } from 'lucide-react'
import { download, upload } from '../api'
import FilePicker from './FilePicker'
import Modal from './Modal'
import { Alert } from './ui'
import { t } from '../i18n'

export default function QuizImport({ onClose, onDone }) {
  const [files, setFiles] = useState([])
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async (list, confirm) => {
    setFiles(list)
    setInfo(null)
    setError('')
    if (!list.length) return
    setBusy(true)
    try {
      const d = await upload('/quiz/import/', { file: list[0], confirm })
      setInfo(d)
      if (d.saved) onDone()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (info?.saved) {
    return (
      <Modal title={t('Test import')} icon={CheckCircle2} onClose={onClose} width={560}>
        <div className="stack">
          <Alert kind="success">{t('{n} ta savol yuklandi, jadval {days} ish kuniga yetadi.', { n: info.questions, days: info.days })}</Alert>
          <div className="modal-foot"><button className="btn primary" onClick={onClose}>{t('Yopish')}</button></div>
        </div>
      </Modal>
    )
  }
  return (
    <Modal title={t('Test import')} icon={FileSpreadsheet} onClose={onClose} width={560}>
      <div className="stack">
        <p className="muted">{t("Savollar yozilgan Excel (.xlsx) faylni tanlang. Avval tekshiramiz, tasdiqlaganingizdan keyin saqlaymiz.")}</p>
        <button type="button" className="btn soft sm" style={{ justifySelf: 'start', alignSelf: 'flex-start' }}
          onClick={() => download('/quiz/export/', 'test_savollari.xlsx').catch((e) => setError(e.message))}>
          <Download /> {t('Hozirgi savollarni Excelda yuklab olish')}
        </button>
        <FilePicker files={files} onChange={(l) => send(l)} accept=".xlsx" multiple={false} label={t('Excel fayl tanlash')} />
        {busy && <div className="muted"><LoaderCircle className="spin" size={16} /> {t('Yuklanmoqda…')}</div>}
        {error && <Alert kind="error">{error}</Alert>}
        {info?.error_count > 0 && (
          <Alert kind="error">
            <b>{t('Faylda {n} ta xato bor. Tuzatib, qayta yuklang.', { n: info.error_count })}</b>
            <ul className="quiz-errors">{info.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          </Alert>
        )}
        {info && !info.error_count && (
          <>
            <Alert kind="info">
              <b>{t('{n} ta savol: {graded} ta bilim, {jokes} ta hazil. Yangisi: {fresh} ta.', { n: info.questions, graded: info.graded, jokes: info.questions - info.graded, fresh: info.new })}</b>
              <div className="small">{info.topics.map((x) => `${x.name} — ${x.count}`).join(' · ')}</div>
            </Alert>
            {info.current_days > 0 && (
              <Alert kind="warning">{t('Hozirgi {old} kunlik jadval fayldagi {days} kunlik jadvalga almashadi. Xodimlar natijalari saqlanadi.', { old: info.current_days, days: info.days })}</Alert>
            )}
          </>
        )}
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>{t('Bekor qilish')}</button>
          <button className="btn primary" disabled={busy || !info || info.error_count > 0} onClick={() => send(files, '1')}><Upload /> {t('Import qilish')}</button>
        </div>
      </div>
    </Modal>
  )
}
