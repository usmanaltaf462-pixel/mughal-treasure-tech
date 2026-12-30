import { Link } from '@tanstack/react-router'
import { Plus, Star } from 'lucide-react'
import { FREE_DELIVERY_THRESHOLD, discountPercent, dropActive, effectivePrice, flashActive } from '@/data/catalog'
import type { Product } from '@/data/catalog'
import { formatPKR, img } from '@/lib/format'
import { useCart } from '@/lib/cart'

export function ProductCard({ product, sold, rank }: { product: Product; sold?: number; rank?: number }) {
  const { add } = useCart()
  const off = discountPercent(product)
  const price = effectivePrice(product)
  const soldOut = product.stock <= 0
  const tag = 'rounded border px-1 text-[10px] font-semibold leading-[16px]'

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-lg bg-white shadow-sm transition hover:shadow-md">
      <Link to="/product/$slug" params={{ slug: product.slug }} className="relative block aspect-square overflow-hidden bg-white">
        <img
          src={img(product.images[0], 480, 480)}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-contain p-1 transition duration-500 group-hover:scale-105 ${soldOut ? 'opacity-50 grayscale' : ''}`}
        />
        <div className="absolute left-1.5 top-1.5 flex flex-col items-start gap-1">
          {rank && rank <= 3 && <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">🔥 TOP {rank}</span>}
          {flashActive(product) && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">⚡ FLASH</span>}
          {dropActive(product) && <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">📉 PRICE DROP</span>}
          {product.combo && <span className="rounded bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white">🎁 COMBO · {product.combo.items.length} items</span>}
          {product.honest?.checked && <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">✅ TESTED</span>}
          {product.isNew && <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">NEW</span>}
        </div>
        {off > 0 && <span className="absolute right-0 top-2 rounded-l bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold text-white">-{off}%</span>}
        {soldOut && <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1 text-center text-[11px] font-semibold uppercase tracking-wider text-white">Out of stock</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <Link to="/product/$slug" params={{ slug: product.slug }} className="line-clamp-2 min-h-[2.4em] text-[13px] leading-[1.2] text-ink hover:text-brand-600">
          {product.name}
        </Link>
        {product.nameUr && product.nameUr.trim() !== product.name.trim() && (
          <p className="urdu line-clamp-1 text-[13px] text-ink/60">{product.nameUr}</p>
        )}
        <div className="flex items-end justify-between gap-1 pt-0.5">
          <div className="min-w-0">
            <div className="text-[17px] font-bold leading-tight text-brand-600">{formatPKR(price)}</div>
            {off > 0 && <div className="text-xs text-ink/40 line-through">{formatPKR(product.price)}</div>}
          </div>
          <button
            type="button"
            disabled={soldOut}
            onClick={() => add(product.id)}
            aria-label={`Add ${product.name} to cart`}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-500 text-white transition hover:bg-brand-600 active:scale-95 disabled:cursor-not-allowed disabled:bg-ink/40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className={`${tag} border-emerald-600 text-emerald-700`}>COD</span>
          {price >= FREE_DELIVERY_THRESHOLD && <span className={`${tag} border-brand-600 text-brand-600`}>Free Delivery</span>}
          {sold ? <span className="text-[11px] text-ink/55">{sold} sold</span> : null}
          {product.reviews > 0 && (
            <span className="ml-auto flex items-center gap-0.5 text-[11px] text-ink/60"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{product.rating.toFixed(1)}</span>
          )}
        </div>
      </div>
    </div>
  )
}
