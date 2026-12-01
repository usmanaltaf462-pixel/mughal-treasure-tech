import { Link } from '@tanstack/react-router'
import { Banknote, HelpCircle, Info, Mail, MapPin, PackageSearch, Phone, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { SITE, waLink } from '@/lib/site'
import { Logo } from './Logo'

const perks = [
  { icon: Banknote, image: '/img/perk-cod.webp', title: 'Cash on Delivery', ur: 'ڈیلیوری پر ادائیگی', text: 'Pay when your parcel arrives' },
  { icon: Truck, image: '/img/perk-delivery.webp', title: 'Nationwide Delivery', ur: 'پورے پاکستان میں', text: '2–5 working days' },
  { icon: RotateCcw, image: '/img/perk-returns.webp', title: '7-Day Easy Returns', ur: 'آسان واپسی', text: 'Hassle-free exchanges' },
  { icon: ShieldCheck, image: '/img/perk-quality.webp', title: 'Quality Assured', ur: 'معیار کی ضمانت', text: 'Genuine, tested products' },
]

const PERK_COLORS: Array<[string, string]> = [
  ['#f97316', '#fbbf24'],
  ['#2563eb', '#22d3ee'],
  ['#059669', '#2dd4bf'],
  ['#c026d3', '#fb7185'],
]

export function Perks({ bare = false }: { bare?: boolean }) {
  return (
    <section className={bare ? 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4' : 'mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 sm:gap-4 lg:grid-cols-4'}>
      {perks.map((p, i) => (
        <div
          key={p.title}
          className="group relative overflow-hidden rounded-3xl p-4 text-white shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-5"
          style={{ background: `linear-gradient(135deg, ${PERK_COLORS[i % 4][0]}, ${PERK_COLORS[i % 4][1]})` }}
        >
          <p.icon className="pointer-events-none absolute -bottom-5 -right-5 h-24 w-24 rotate-12 text-white/15 transition duration-300 group-hover:rotate-0 sm:h-28 sm:w-28" />
          <span className="pointer-events-none absolute -left-7 -top-7 h-20 w-20 rounded-full bg-white/10" />
          <img src={p.image} alt="" loading="lazy" className="absolute right-3 top-3 h-[72px] w-[72px] rounded-full object-cover shadow-lg ring-4 ring-white/70 sm:right-4 sm:top-4 sm:h-24 sm:w-24" />
          <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/40 backdrop-blur">
            <p.icon className="h-6 w-6" />
          </span>
          <p className="relative mt-3 text-[15px] font-extrabold leading-tight sm:text-base">{p.title}</p>
          <p className="relative mt-1 text-xs leading-snug text-white/90 sm:text-sm">{p.text}</p>
        </div>
      ))}
    </section>
  )
}

const shopLinks = [
  { label: 'Earbuds', image: '/img/foot-earbuds.webp', search: { q: 'earbuds' } },
  { label: 'Smart Watches', image: '/img/foot-watches.webp', search: { q: 'watch' } },
  { label: 'Kids Items', image: '/img/foot-kids.webp', search: { category: 'kids' } },
  { label: 'Chargers', image: '/img/foot-chargers.webp', search: { q: 'charger' } },
]

const careLinks = [
  { to: '/track', label: 'Track Order', icon: PackageSearch },
  { to: '/faq', label: 'How to Order & FAQ', icon: HelpCircle },
  { to: '/about', label: 'About Us', icon: Info },
  { to: '/contact', label: 'Contact Us', icon: Phone },
] as const

function FootCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative rounded-2xl bg-white px-2 pb-4 pt-8 shadow-md ring-1 ring-orange-100">
      <h3 className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-500 px-5 py-1.5 text-base font-extrabold text-white shadow">{title}</h3>
      {children}
    </div>
  )
}

export function Footer() {
  return (
    <footer className="mt-8 pt-6" style={{ background: 'linear-gradient(180deg,#fff1e2 0%,#fff9f3 100%)' }}>
      <div className="mx-auto grid max-w-7xl gap-8 px-2 sm:px-4 lg:grid-cols-2">
        <FootCard title="Shop Categories">
          <div className="grid grid-cols-4 divide-x divide-orange-100">
            {shopLinks.map((l) => (
              <Link key={l.label} to="/shop" search={l.search} className="flex flex-col items-center gap-1.5 px-1 text-center">
                <img src={l.image} alt="" loading="lazy" className="h-16 w-16 rounded-full object-cover ring-2 ring-orange-100 sm:h-20 sm:w-20" />
                <span className="text-xs font-bold text-ink sm:text-sm">{l.label}</span>
              </Link>
            ))}
          </div>
        </FootCard>
        <FootCard title="Customer Care">
          <div className="grid grid-cols-4 divide-x divide-orange-100">
            {careLinks.map((l) => (
              <Link key={l.to} to={l.to} className="flex flex-col items-center gap-1.5 px-1 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-orange-50 text-brand-600 ring-2 ring-orange-100 sm:h-14 sm:w-14"><l.icon className="h-6 w-6" /></span>
                <span className="text-[11px] font-bold leading-tight text-ink sm:text-sm">{l.label}</span>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-ink/60">
            <Link to="/shipping-returns" className="font-semibold text-brand-600 hover:underline">Shipping &amp; Returns</Link>
            <span className="mx-2">•</span>
            <Link to="/privacy" className="font-semibold text-brand-600 hover:underline">Privacy Policy</Link>
          </p>
        </FootCard>
      </div>
      <div className="mt-8 text-white" style={{ background: '#14213d' }}>
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-sm space-y-2">
            <Logo onBrand />
            <p className="text-sm text-white/75">Electronics and kids items you can trust, delivered all over Pakistan with Cash on Delivery.</p>
          </div>
          <ul className="space-y-1.5 text-sm text-white/90">
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-orange-300" /><a href={waLink()} target="_blank" rel="noopener noreferrer" className="hover:underline">{SITE.phoneDisplay} (WhatsApp)</a></li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-orange-300" />{SITE.email}</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-orange-300" />{SITE.city}</li>
          </ul>
        </div>
        <div className="border-t border-white/15 py-3 text-center text-xs text-white/60">© {new Date().getFullYear()} Mughal Treasure Tech. All prices in PKR.</div>
      </div>
    </footer>
  )
}
