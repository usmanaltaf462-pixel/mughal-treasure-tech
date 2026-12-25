import { Link, createFileRoute } from '@tanstack/react-router'
import { BadgeCheck, BadgePercent, Banknote, ChevronLeft, ChevronRight, ClipboardCheck, Headphones, Headset, Megaphone, MessageCircle, PackageCheck, PackageSearch, ShoppingBag, ToyBrick, Truck, Zap, Tag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ProductCard } from '@/components/ProductCard'
import { Countdown } from '@/components/Countdown'
import { categories, dropActive, flashActive, getCombos, products } from '@/data/catalog'
import type { Product } from '@/data/catalog'
import { img } from '@/lib/format'
import { DateStrip } from '@/components/DateStrip'
import { SITE, waLink } from '@/lib/site'

export const Route = createFileRoute('/_store/')({
  component: Home,
})

const banners = [
  { image: '/img/banner-home.webp', alt: 'Mughal Treasure Tech — tech and toys, Cash on Delivery', search: {} },
  { image: '/img/banner-earbuds.webp', alt: 'Wireless earbuds, gaming earbuds, neckbands and smart watches', search: { category: 'electronics' } },
  { image: '/img/banner-kids.webp', alt: 'Kids toys — educational toys, remote control toys, school bags and bottles', search: { category: 'kids' } },
  { image: '/img/banner-accessories.webp', alt: 'Smart gadgets — smart watches, neckbands, wireless earbuds, chargers and power banks', search: { category: 'electronics' } },
  { image: '/img/banner-cod.webp', alt: 'Cash on Delivery across Pakistan, free delivery over Rs 5,000', search: {} },
]

const slides = banners

function Hero() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setI((n) => (n + 1) % slides.length), 5000)
    return () => clearTimeout(t)
  }, [i])
  const go = (d: number) => setI((n) => (n + d + slides.length) % slides.length)

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 md:pt-6">
      <h1 className="sr-only">Mughal Treasure Tech — Electronics and Kids Items in Pakistan</h1>
      <div className="relative overflow-hidden rounded-3xl bg-cream">
        <div className="relative aspect-[2/1]">
          {slides.map((b, idx) => (
            <Link
              key={b.image}
              to="/shop"
              search={b.search}
              className={`absolute inset-0 transition-opacity duration-700 ${idx === i ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
              aria-hidden={idx !== i}
              tabIndex={idx === i ? 0 : -1}
            >
              <img src={img(b.image, 1600)} alt={b.alt} className="h-full w-full object-cover" fetchPriority={idx === 0 ? 'high' : 'auto'} />
            </Link>
          ))}
        </div>
        <button type="button" onClick={() => go(-1)} className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white backdrop-blur hover:bg-black/40" aria-label="Previous banner">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => go(1)} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white backdrop-blur hover:bg-black/40" aria-label="Next banner">
          <ChevronRight className="h-5 w-5" />
        </button>
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
          {slides.map((b, idx) => (
            <button key={b.image} type="button" onClick={() => setI(idx)} className={`h-2 rounded-full transition-all ${idx === i ? 'w-6 bg-white' : 'w-2 bg-white/60'}`} aria-label={`Show banner ${idx + 1}`} />
          ))}
        </div>
      </div>
    </section>
  )
}

function Panel({ title, ur, to, children, id }: { title: string; ur?: string; to?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mx-auto max-w-7xl px-2 sm:px-4">
      <div className="rounded-xl bg-white p-3 shadow-sm sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="flex items-baseline gap-2 text-lg font-extrabold text-ink sm:text-xl">
            <span className="h-5 w-1 rounded bg-brand-500" />
            {title}
            {ur && <span className="urdu text-sm font-medium text-brand-600">{ur}</span>}
          </h2>
          {to}
        </div>
        {children}
      </div>
    </section>
  )
}

const more = (to: string, search?: object) => (
  <Link to="/shop" search={search as never} className="shrink-0 rounded border border-brand-500 px-2.5 py-1 text-xs font-bold uppercase text-brand-600 hover:bg-brand-50" data-to={to}>Shop more ›</Link>
)

const GRID = 'grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5'

function CategoryIcons({ hasFlash }: { hasFlash: boolean }) {
  const circle = 'grid h-14 w-14 place-items-center rounded-full text-white shadow-md sm:h-16 sm:w-16'
  const label = 'mt-1.5 block max-w-[72px] text-center text-[11px] font-semibold leading-tight text-ink'
  const icons: Record<string, React.ReactNode> = { electronics: <Headphones className="h-6 w-6" />, kids: <ToyBrick className="h-6 w-6" /> }
  const colors = ['linear-gradient(135deg,#2563eb,#22d3ee)', 'linear-gradient(135deg,#db2777,#fb923c)']
  return (
    <section className="mx-auto max-w-7xl px-2 sm:px-4">
      <div className="no-scrollbar flex gap-4 overflow-x-auto rounded-xl bg-white px-4 py-3 shadow-sm md:justify-center md:gap-8">
        {categories.map((c, i) => (
          <Link key={c.id} to="/shop" search={{ category: c.slug }} className="shrink-0">
            <span className={circle} style={{ background: colors[i % 2] }}>{icons[c.slug] || <Tag className="h-6 w-6" />}</span>
            <span className={label}>{c.name}</span>
          </Link>
        ))}
        {hasFlash && (
          <a href="#flash" className="shrink-0">
            <span className={circle} style={{ background: 'linear-gradient(135deg,#dc2626,#f97316)' }}><Zap className="h-6 w-6" /></span>
            <span className={label}>Flash Sale</span>
          </a>
        )}
        <Link to="/shop" search={{ sale: true }} className="shrink-0">
          <span className={circle} style={{ background: 'linear-gradient(135deg,#059669,#2dd4bf)' }}><BadgePercent className="h-6 w-6" /></span>
          <span className={label}>Deals</span>
        </Link>
        <Link to="/track" className="shrink-0">
          <span className={circle} style={{ background: 'linear-gradient(135deg,#7c3aed,#c026d3)' }}><PackageSearch className="h-6 w-6" /></span>
          <span className={label}>Track Order</span>
        </Link>
      </div>
    </section>
  )
}

function PillTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex items-center justify-center py-1">
      <span className="absolute inset-x-1 top-1/2 h-0.5 bg-brand-500/50" />
      <h2 className="relative flex items-center gap-2 rounded-full bg-brand-500 px-6 py-2 text-lg font-extrabold text-white shadow-md sm:text-xl">{children}</h2>
    </div>
  )
}

const WHY = [
  { icon: Truck, label: 'All Pakistan Delivery' },
  { icon: Banknote, label: 'Cash on Delivery' },
  { icon: BadgeCheck, label: 'Quality Products' },
  { icon: Headset, label: 'WhatsApp Support' },
]

function WhyShop() {
  return (
    <section className="mx-auto max-w-7xl px-2 pt-4 sm:px-4">
      <div className="relative rounded-2xl bg-white px-1 pb-4 pt-8 shadow-md ring-1 ring-orange-100">
        <h2 className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-500 px-6 py-1.5 text-lg font-extrabold text-white shadow sm:text-xl">Why Shop With Us?</h2>
        <div className="grid grid-cols-4 divide-x divide-orange-100">
          {WHY.map((w) => (
            <div key={w.label} className="flex flex-col items-center gap-1.5 px-1 text-center">
              <w.icon className="h-9 w-9 text-brand-500 sm:h-12 sm:w-12" strokeWidth={1.8} />
              <span className="text-[11px] font-bold leading-tight text-ink sm:text-base">{w.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  { icon: ShoppingBag, title: 'Product chunein', ur: 'پسند کریں', text: 'Photo, qeemat aur video dekh kar apna product cart mein daalein.' },
  { icon: ClipboardCheck, title: 'Order place karein', ur: 'آرڈر دیں', text: 'Naam, phone aur address likhein. Aap ko order number milta hai, Track page se parcel dekh sakte hain.' },
  { icon: PackageCheck, title: 'Parcel aane par payment', ur: 'ڈیلیوری پر ادائیگی', text: 'Cash on Delivery: parcel milne par payment karein. 7 din easy return.' },
]

function HowToOrder() {
  return (
    <Panel title="Order Kaise Karein?" ur="آرڈر کیسے کریں">
      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((st, i) => (
          <li key={st.title} className="flex items-start gap-3 rounded-xl bg-orange-50 p-3 ring-1 ring-orange-100">
            <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-500 text-white">
              <st.icon className="h-6 w-6" strokeWidth={1.9} />
              <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-ink text-[11px] font-bold">{i + 1}</span>
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2 font-extrabold text-ink">{st.title}<span className="urdu text-xs font-medium text-brand-600">{st.ur}</span></p>
              <p className="mt-0.5 text-sm leading-snug text-ink/70">{st.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div dir="rtl" className="mt-3 flex flex-col items-stretch gap-2 rounded-xl bg-ink px-3 py-2 text-white sm:flex-row sm:items-center sm:justify-between">
        <p className="urdu text-sm sm:text-base" style={{ lineHeight: 2.1 }}>
          <span className="mb-1 block text-lg font-extrabold text-yellow-300 sm:text-xl" style={{ lineHeight: 2.3 }}>جو دکھایا، وہی ملے گا</span>
          سات دن آسان واپسی، کیش آن ڈیلیوری۔ سوال ہو تو پوچھیں۔
        </p>
        <a href={waLink()} target="_blank" rel="noopener noreferrer" style={{ lineHeight: 1.6 }} className="urdu inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#25d366] px-4 py-1.5 text-sm font-bold text-white shadow hover:brightness-95">
          <MessageCircle className="h-4 w-4" /> واٹس ایپ: <bdi>{SITE.phoneDisplay}</bdi>
        </a>
      </div>
    </Panel>
  )
}

function TodayDeals() {
  return (
    <section className="mx-auto max-w-7xl px-2 sm:px-4">
      <Link to="/shop" search={{ sale: true }} className="relative block overflow-hidden rounded-2xl p-3 text-white shadow-md sm:p-5" style={{ background: 'linear-gradient(120deg,#ff8a1f 0%,#f4510a 100%)' }}>
        <div className="flex items-center gap-2 sm:gap-5">
          <Megaphone className="h-14 w-14 shrink-0 -rotate-12 drop-shadow sm:h-24 sm:w-24" strokeWidth={1.6} />
          <div className="min-w-0 flex-1">
            <p className="text-xl font-black italic leading-[1.05] sm:text-5xl">Today&apos;s<br />Special Deals</p>
            <span className="mt-1.5 inline-block -skew-x-12 rounded bg-yellow-300 px-2.5 py-1 text-[10px] font-extrabold text-ink sm:text-lg">Quality Products at Affordable Prices</span>
          </div>
          <div className="shrink-0 -rotate-6 rounded-lg border-2 border-dashed border-white/70 bg-red-600 px-2.5 py-2 text-center shadow-lg sm:px-5 sm:py-4">
            <p className="text-sm font-black leading-tight sm:text-3xl">Order Now</p>
            <p className="text-[9px] font-bold leading-tight sm:text-base">Cash on Delivery<br />Available</p>
          </div>
        </div>
      </Link>
    </section>
  )
}

function BestSellers({ fallback }: { fallback: Array<Product> }) {
  const [rows, setRows] = useState<Array<{ id: string; sold: number }> | null>(null)
  useEffect(() => {
    fetch('/api/bestsellers').then((r) => r.json()).then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => setRows([]))
  }, [])
  if (rows === null) return null
  const ranked = rows.map((r) => products.find((p) => p.id === r.id)).filter(Boolean) as Array<Product>
  const sold = new Map(rows.map((r) => [r.id, r.sold]))
  // Only call it "Best Selling" when real orders back it up (at least 4 products have sold).
  const real = ranked.length >= 4
  const list = (real ? ranked : [...ranked, ...fallback.filter((p) => !ranked.includes(p))]).slice(0, 10)
  if (!list.length) return null
  return (
    <section className="mx-auto max-w-7xl space-y-3 px-2 sm:px-4">
      <PillTitle>{real ? '★ Best Selling Products' : '★ Popular Picks'}</PillTitle>
      <div className={GRID}>
        {list.map((p, i) => (
          <ProductCard key={p.id} product={p} sold={real ? sold.get(p.id) : undefined} rank={real ? i + 1 : undefined} />
        ))}
      </div>
    </section>
  )
}

function Home() {
  // Featured first, Electronics and Kids Items mixed, then everything else: the "Just For You" grid.
  const byCat = categories.map((c) => products.filter((p) => p.categoryId === c.id && p.featured))
  const mixed: typeof products = []
  for (let n = 0; n < 40; n++) for (const list of byCat) if (list[n]) mixed.push(list[n])
  const justForYou = [...mixed, ...products.filter((p) => !mixed.includes(p))]
  const flash = products.filter((p) => flashActive(p))
  const combos = getCombos()
  const drops = products.filter((p) => dropActive(p)).slice(0, 5)
  const soonest = flash.map((p) => p.flashEnds as string).sort()[0]
  const [, refresh] = useState(0)
  const [shown, setShown] = useState(10)

  return (
    <div className="space-y-3 pb-6 pt-2 md:space-y-4">
      <DateStrip />
      <Hero />
      <CategoryIcons hasFlash={flash.length > 0} />

      {flash.length > 0 && (
        <Panel
          id="flash"
          title="⚡ Flash Sale"
          to={
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink/60">Ends in</span>
              <Countdown to={soonest} onEnd={() => refresh((n) => n + 1)} className="rounded bg-ink px-2 py-1 font-mono text-sm font-bold tabular-nums text-white" />
              {more('flash', { sale: true })}
            </div>
          }
        >
          <div className={GRID}>
            {flash.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </Panel>
      )}

      {combos.length > 0 && (
        <Panel id="combos" title="🎁 Combo Deals" ur="کومبو آفر">
          <div className={GRID}>
            {combos.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Shop by Category" ur="زمرہ کے مطابق">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2 sm:gap-4">
          {categories.map((c) => (
            <Link key={c.id} to="/shop" search={{ category: c.slug }} className="group text-center">
              <div className="aspect-[16/9] overflow-hidden rounded-lg bg-brand-50">
                <img src={img(c.image, 320, 320)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <p className="mt-1.5 text-sm font-bold">{c.name}</p>
            </Link>
          ))}
        </div>
      </Panel>

      {drops.length > 0 && (
        <Panel title="Price Drop 📉" ur="قیمت میں کمی" to={more('drop', { sale: true })}>
          <div className={GRID}>
            {drops.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Just For You" ur="آپ کے لیے">
        <div className={GRID}>
          {justForYou.slice(0, shown).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {shown < justForYou.length && (
          <button type="button" onClick={() => setShown((n) => n + 10)} className="mx-auto mt-4 block rounded border-2 border-brand-500 px-10 py-2 text-sm font-bold uppercase text-brand-600 hover:bg-brand-50">
            Mazeed dekhein
          </button>
        )}
      </Panel>

      <section className="mx-auto max-w-7xl px-2 sm:px-4">
        <Link to="/shop" className="block overflow-hidden rounded-xl shadow-sm">
          <img src={img('/img/cod-section.webp', 1400)} alt="Pay only when your order arrives. Cash on Delivery across Karachi, Lahore, Islamabad and 100+ cities. No card needed." loading="lazy" className="h-auto w-full" />
        </Link>
      </section>

      <WhyShop />

      <BestSellers fallback={justForYou} />

      <TodayDeals />

      <HowToOrder />
    </div>
  )
}
