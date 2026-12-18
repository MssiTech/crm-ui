// Hujjat matnini ko'rsatadi: «## » — bo'lim sarlavhasi, «- » — ro'yxat bandi, qolgani — xatboshi.
// HTML sifatida emas, oddiy matn sifatida chiqariladi (xavfsiz).
export default function LegalText({ body }) {
  const blocks = []
  let list = null
  for (const raw of (body || '').split('\n')) {
    const line = raw.trim()
    if (line.startsWith('- ')) {
      if (!list) blocks.push((list = { type: 'ul', items: [] }))
      list.items.push(line.slice(2))
      continue
    }
    list = null
    if (!line) continue
    if (line.startsWith('## ')) blocks.push({ type: 'h', text: line.slice(3) })
    else blocks.push({ type: 'p', text: line })
  }
  return (
    <div className="legal-text">
      {blocks.map((b, i) =>
        b.type === 'h' ? <h3 key={i}>{b.text}</h3>
          : b.type === 'ul' ? <ul key={i}>{b.items.map((t, j) => <li key={j}>{t}</li>)}</ul>
            : <p key={i}>{b.text}</p>,
      )}
    </div>
  )
}
