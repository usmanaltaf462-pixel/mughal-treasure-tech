import { nextTier, tierPercent } from '@/data/catalog'

/** Small "buy more, save more" note shown under a cart line. */
export function DealNudge({ qty, combo }: { qty: number; combo?: boolean }) {
  if (combo) return <p className="text-xs font-semibold text-green-700">🎁 Combo deal price</p>
  const pct = tierPercent(qty)
  const next = nextTier(qty)
  if (!pct && !next) return null
  return (
    <p className="text-xs font-semibold text-green-700">
      {pct > 0 && <span>🎁 Qty deal −{pct}%</span>}
      {pct > 0 && next && <span className="text-ink/30"> · </span>}
      {next && <span className="text-amber-700">{next.qty - qty} aur lo, {next.percent}% off</span>}
    </p>
  )
}
