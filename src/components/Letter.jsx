import { spaced } from '../templating'
import { t } from '../i18n'

// Ariza "qog'oz varaq" ko'rinishida: o'ngda kimga/kimdan, o'rtada ARIZA (XABARNOMA...), matn, sana va imzo.
// Bo'sh o'rinbosarlar (hali to'ldirilmagan sana va h.k.) ajratib ko'rsatiladi.

function Text({ value }) {
  // "{...}" yoki "__" ko'rinishidagi to'ldirilmagan joylarni belgilash
  const parts = String(value || '').split(/(\{[a-z_]+\})/g)
  return parts.map((p, i) => (/^\{[a-z_]+\}$/.test(p) ? <mark key={i}>{p}</mark> : p))
}

// Imzo uchun qisqa ism: "Oripova Dilafruz Ismatullayevna" -> "D.Oripova"
function shortName(fio) {
  const [last, first] = String(fio || '').trim().split(/\s+/)
  return first ? `${first[0]}.${last}` : last || ''
}

export default function Letter({ header, body, extra, fio, date, empty, title = 'ARIZA', number, numberDate }) {
  return (
    <div className="letter">
      {header && <div className="letter-head"><Text value={header} /></div>}
      <div className="letter-title">{spaced(title)}</div>
      {number && <div className="letter-number">№ {number}{numberDate ? ` · ${numberDate}` : ''}</div>}
      {body ? (
        <div className="letter-body"><Text value={body} /></div>
      ) : (
        <div className="letter-body muted">{empty || t("Ariza matni shu yerda paydo bo'ladi")}</div>
      )}
      {extra && <div className="letter-body"><Text value={extra} /></div>}
      <div className="letter-sign">
        <span><b>{shortName(fio)}</b></span>
        <span>{date} yil</span>
        <span className="letter-imzo">_____________<small>(imzo)</small></span>
      </div>
    </div>
  )
}
