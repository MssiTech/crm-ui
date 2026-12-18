// Holat belgisi: { label, cls } ko'rinishidagi yorliq
export default function Pill({ def, fallback }) {
  if (!def) return <span className="pill gray">{fallback}</span>
  return <span className={`pill ${def.cls}`}>{def.label}</span>
}
