import categoryData from './categories.json'
import dealData from './deals.json'
import productData from './products.json'
/**
 * STUB DATA — storefront catalog fixtures.
 *
 * This is the single source of catalog data for the first milestone. A later
 * milestone replaces these exports with database queries (see PLAN.md) while
 * keeping the same `Category` / `Product` shapes so the UI does not change.
 */

export interface Category {
  id: string
  slug: string
  name: string
  nameUr: string
  image: string
  /** Optional parent, so categories can nest without a schema change. */
  parentId?: string | null
}

export interface Product {
  id: string
  slug: string
  name: string
  nameUr: string
  categoryId: string
  images: Array<string>
  shortDescription: string
  description: string
  highlights: Array<string>
  /** Regular price in PKR. */
  price: number
  /** Discounted sale price in PKR, if on sale. */
  salePrice?: number | null
  flashPrice?: number | null // flash sale price, used only until flashEnds
  flashEnds?: string | null // ISO time when the flash sale stops
  drop?: { from: number; at: string } | null // set when the price was lowered
  stock: number
  rating: number
  reviews: number
  featured?: boolean
  isNew?: boolean
  hidden?: boolean
  /** Set only on a combo deal, which behaves like a product with its own page and price. */
  combo?: { items: Array<{ id: string; name: string; slug: string }> }
  /** Facts + FAQ the product chat bot uses to answer customers (specs, battery, box contents, warranty…). */
  botInfo?: string
  /** The seller's plain, honest opinion shown to customers (quality grade, who it suits, own test, checked before dispatch). */
  honest?: Honest
  /** YouTube watch link or an uploaded /vid/xxx.mp4 file. */
  video?: string | null
  createdAt: string
}

export const categories: Array<Category> = categoryData as Array<Category>

// Products live in products.json (managed from the /admin page).
const allProducts = productData as Array<Product>
// Hidden products are not shown in the store (shop, search, home).
export const products: Array<Product> = allProducts.filter((p) => !p.hidden)

export const DELIVERY_FEE = 250
export const FREE_DELIVERY_THRESHOLD = 5000

export const pakistanCities = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta',
  'Hyderabad', 'Sialkot', 'Gujranwala', 'Bahawalpur', 'Sargodha', 'Sukkur', 'Abbottabad', 'Other',
]

export function getCategory(id: string) {
  return categories.find((c) => c.id === id)
}
export function getCategoryBySlug(slug: string) {
  return categories.find((c) => c.slug === slug)
}
export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug) ?? getCombos().find((p) => p.slug === slug)
}
export function getProduct(id: string): Product | undefined {
  if (id.startsWith('combo:')) {
    const c = dealConfig.combos.find((x) => 'combo:' + x.id === id)
    return (c && comboProduct(c)) || undefined
  }
  // Includes hidden products so existing carts and orders keep working.
  return allProducts.find((p) => p.id === id)
}
export type PriceFields = Pick<Product, 'price' | 'salePrice'> & Partial<Pick<Product, 'flashPrice' | 'flashEnds'>>
export function flashActive(p: Partial<Pick<Product, 'flashPrice' | 'flashEnds'>>) {
  return !!p.flashPrice && !!p.flashEnds && new Date(p.flashEnds).getTime() > Date.now()
}
export function effectivePrice(p: PriceFields) {
  if (flashActive(p) && (p.flashPrice as number) < p.price) return p.flashPrice as number
  return p.salePrice && p.salePrice < p.price ? p.salePrice : p.price
}
export function discountPercent(p: PriceFields) {
  const e = effectivePrice(p)
  return e < p.price ? Math.round(((p.price - e) / p.price) * 100) : 0
}
// A recent price drop (last 14 days) that is still in effect.
export function dropActive(p: Product) {
  return !!p.drop && Date.now() - new Date(p.drop.at).getTime() < 14 * 864e5 && effectivePrice(p) < p.drop.from
}

// ---------- Deals: "buy more, save more" tiers and combo deals (managed from /admin → Deals) ----------
export interface DealTier { qty: number; percent: number }
export interface Combo {
  id: string
  slug: string
  title: string
  titleUr?: string
  productIds: Array<string>
  price: number
  /** Poster-style picture with all the combo's products together (made in admin). */
  image?: string
  active: boolean
  endsAt?: string | null
  createdAt?: string
}
interface DealConfig { tiersOn: boolean; tiers: Array<DealTier>; combos: Array<Combo> }
const dealConfig = dealData as DealConfig

export const dealTiers: Array<DealTier> = dealConfig.tiersOn ? [...dealConfig.tiers].sort((a, b) => a.qty - b.qty) : []
/** Discount percent for buying `qty` of the same product (0 when no tier applies). */
export function tierPercent(qty: number) {
  let pct = 0
  for (const t of dealTiers) if (qty >= t.qty) pct = t.percent
  return pct
}
export function nextTier(qty: number) {
  return dealTiers.find((t) => t.qty > qty) ?? null
}
export function tierPrice(unit: number, qty: number) {
  const pct = tierPercent(qty)
  return pct > 0 ? Math.round(unit * (1 - pct / 100)) : unit
}

/** A combo as a product-like item: own page, price, stock and photos, so cart and orders need no special case. */
export function comboProduct(c: Combo): Product | null {
  if (!c.active || (c.endsAt && Date.parse(c.endsAt) <= Date.now())) return null
  const ps: Array<Product> = []
  for (const id of c.productIds) {
    const p = allProducts.find((x) => x.id === id)
    if (!p || p.hidden || p.stock <= 0) return null
    ps.push(p)
  }
  if (ps.length < 2) return null
  const regular = ps.reduce((sum, p) => sum + effectivePrice(p), 0)
  const save = regular - c.price
  const names = ps.map((p) => p.name.trim())
  return {
    id: 'combo:' + c.id,
    slug: c.slug,
    name: c.title,
    nameUr: c.titleUr || c.title,
    categoryId: ps[0].categoryId,
    images: [...(c.image ? [c.image] : []), ...ps.map((p) => p.images[0]).filter(Boolean)],
    shortDescription: `${ps.length} products ek saath sasta: ${names.join(' + ')}`,
    description: `Get ${ps.length} products together at one special combo price${save > 0 ? ` and save Rs ${save.toLocaleString('en-PK')} compared with buying them one by one` : ''}.\n\nIncluded in this combo:\n${names.map((n) => '• ' + n).join('\n')}`,
    highlights: names,
    price: Math.max(regular, c.price),
    salePrice: c.price,
    stock: Math.min(...ps.map((p) => p.stock)),
    rating: 0,
    reviews: 0,
    featured: false,
    isNew: false,
    createdAt: c.createdAt || '',
    combo: { items: ps.map((p) => ({ id: p.id, name: p.name, slug: p.slug })) },
  }
}
export function getCombos(): Array<Product> {
  return dealConfig.combos.map(comboProduct).filter((p): p is Product => !!p)
}

// ---------- Honest Card ----------
export type HonestGrade = 'budget' | 'medium' | 'good' | 'premium'
export interface Honest { grade?: HonestGrade; checked?: boolean; forWho?: string; notFor?: string; tested?: string }
export const HONEST_GRADES: Record<HonestGrade, { label: string; line: string; cls: string }> = {
  budget: { label: 'Budget', line: 'Sasti qeemat, rozana halke istemal ke liye', cls: 'bg-amber-100 text-amber-800' },
  medium: { label: 'Medium', line: 'Qeemat ke hisaab se theek quality', cls: 'bg-sky-100 text-sky-800' },
  good: { label: 'Achhi', line: 'Achhi quality, rozana ke liye bharosemand', cls: 'bg-green-100 text-green-800' },
  premium: { label: 'Premium', line: 'Umda quality aur finishing', cls: 'bg-purple-100 text-purple-800' },
}
