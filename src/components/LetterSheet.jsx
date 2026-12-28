// Word varag'iga o'xshash xat: kimga/kimdan, sarlavha, matn, sana va imzo joyi.
// letter — serverdan ({ head, title, date, sign, sign_hint, signed }); Word fayl ham shu ma'lumotdan yasaladi (tasks/letter.py).
import { useState } from 'react'
import { Download, FileText, LoaderCircle, Printer } from 'lucide-react'
import { download } from '../api'
import { t } from '../i18n'
import { Alert } from './ui'

export default function LetterSheet({ id, letter, text, onChange, placeholder, maxLength }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const empty = !text.trim()

  const word = async () => {
    setBusy(true)
    setError('')
    try { await download(`/explanations/${id}/docx/`, `${t('Tushuntirish xati')}.docx`, { text }) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="wl">
      <div className="wl-bar no-print">
        <span className="wl-name"><FileText /> {t('Tushuntirish xati')}</span>
        <button type="button" onClick={() => window.print()} disabled={empty}><Printer /> {t('Chop etish')}</button>
        <button type="button" onClick={word} disabled={empty || busy}>{busy ? <LoaderCircle className="spin" /> : <Download />} {t('Word fayl')}</button>
      </div>
      {error && <Alert kind="error">{error}</Alert>}
      <div className="wl-desk">
        <div className="wl-sheet">
          <div className="wl-head">{letter.head.map(([line, name], i) => <div key={i}>{line && <span>{line}</span>}<b>{name}</b></div>)}</div>
          <div className="wl-title">{letter.title}</div>
          {onChange && (
            // Nusxa matn varaqni yozilgan sari o'zi uzaytiradi
            <div className="wl-edit no-print" data-text={`${text || placeholder} `}>
              <textarea value={text} maxLength={maxLength} placeholder={placeholder} aria-label={t('Xat matni')}
                onChange={(e) => onChange(e.target.value)} />
            </div>
          )}
          <div className={`wl-body ${onChange ? 'print-only' : ''}`}>{text.split('\n').map((p, i) => <p key={i}>{p}</p>)}</div>
          <div className="wl-foot">
            <span>{letter.date}</span>
            {letter.signed ? (
              <span className="wl-stamp"><small>{letter.signed.title}</small><b>{letter.signed.name}</b><small>{letter.signed.when}</small></span>
            ) : (
              <>
                {onChange && <span className="wl-stamp empty no-print"><b>{letter.sign}</b><small>{t("Yuborganingizda elektron imzo qo'yiladi")}</small></span>}
                <span className={`wl-sign ${onChange ? 'print-only' : ''}`}><i>{letter.sign_hint}</i> {letter.sign}</span>
              </>
            )}
          </div>
        </div>
      </div>
      {onChange && <div className="wl-status no-print">{t('{n} / {max} belgi', { n: text.length, max: maxLength })}</div>}
    </div>
  )
}
