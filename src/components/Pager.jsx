// Raqamli sahifalash: ‹ 1 … 4 5 [6] 7 8 … 20 ›
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { t } from '../i18n'

// Ko'rsatiladigan raqamlar: birinchi, oxirgi va joriy atrofidagi 2 tadan; oraliqlar «…»
export function pageItems(page, pages, around = 2) {
  const set = new Set([1, pages])
  for (let p = page - around; p <= page + around; p += 1) if (p >= 1 && p <= pages) set.add(p)
  const nums = [...set].sort((a, b) => a - b)
  const out = []
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] === 2) out.push(n - 1) // bitta tushib qolgan raqam — «…» o'rniga o'zi
    else if (i > 0 && n - nums[i - 1] > 2) out.push(`gap${i}`)
    out.push(n)
  })
  return out
}

export default function Pager({ page, pages, onChange, total }) {
  if (!pages || pages <= 1) return null
  const go = (p) => {
    if (p < 1 || p > pages || p === page) return
    onChange(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <nav className="pager" aria-label={t('Sahifalar')}>
      <button type="button" className="btn sm icon" disabled={page <= 1} onClick={() => go(page - 1)} aria-label={t('Oldingi')}>
        <ChevronLeft />
      </button>
      {pageItems(page, pages).map((p) => (typeof p === 'string'
        ? <span key={p} className="pager-gap">…</span>
        : (
          <button key={p} type="button" className={`pager-num ${p === page ? 'on' : ''}`} aria-current={p === page ? 'page' : undefined}
            onClick={() => go(p)}>{p}</button>
        )))}
      <button type="button" className="btn sm icon" disabled={page >= pages} onClick={() => go(page + 1)} aria-label={t('Keyingi')}>
        <ChevronRight />
      </button>
      {total != null && <span className="muted small pager-total">{t('Jami: {n} ta', { n: total })}</span>}
    </nav>
  )
}
