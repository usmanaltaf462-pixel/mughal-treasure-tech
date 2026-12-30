import { HONEST_GRADES, type Honest } from '@/data/catalog'

/** The seller's plain opinion about a product: quality level, who it suits (and who it does not), own test, checked before dispatch. */
export function HonestCard({ honest }: { honest?: Honest }) {
  if (!honest || (!honest.grade && !honest.checked && !honest.forWho && !honest.notFor && !honest.tested)) return null
  const g = honest.grade ? HONEST_GRADES[honest.grade] : null
  return (
    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm">
      <p className="font-extrabold text-emerald-900">🤝 Hamari saaf raye</p>
      <ul className="mt-2 space-y-1.5 text-ink/80">
        {g && <li><span className={'mr-1.5 rounded-full px-2 py-0.5 text-xs font-bold ' + g.cls}>{g.label}</span>{g.line}</li>}
        {honest.forWho && <li>✅ <b>Kis ke liye theek hai:</b> {honest.forWho}</li>}
        {honest.notFor && <li>⚠️ <b>Kis ke liye nahi:</b> {honest.notFor}</li>}
        {honest.tested && <li>🧪 <b>Hamara test:</b> {honest.tested}</li>}
        {honest.checked && <li>🔍 <b>Dispatch se pehle har piece chala kar check hota hai</b> ✅</li>}
      </ul>
    </div>
  )
}
