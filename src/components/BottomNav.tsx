import { Link, useRouterState } from '@tanstack/react-router'
import { Bot, Home, LayoutGrid, PackageSearch, ShoppingBag } from 'lucide-react'
import { useCart } from '@/lib/cart'

export function BottomNav({ hidden }: { hidden: boolean }) {
  const { count, setOpen } = useCart()
  const path = useRouterState({ select: (s) => s.location.pathname })
  if (hidden) return null
  const item = (active: boolean) => 'flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ' + (active ? 'text-brand-600' : 'text-ink/55')
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,.06)] lg:hidden" aria-label="Main">
      <Link to="/" className={item(path === '/')}><Home className="h-5 w-5" />Home</Link>
      <Link to="/shop" className={item(path === '/shop')}><LayoutGrid className="h-5 w-5" />Categories</Link>
      <button type="button" onClick={() => setOpen(true)} className={item(false) + ' relative'}>
        <ShoppingBag className="h-5 w-5" />Cart
        {count > 0 && <span className="absolute right-[26%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{count}</span>}
      </button>
      <Link to="/track" className={item(path === '/track')}><PackageSearch className="h-5 w-5" />Track</Link>
      <button type="button" onClick={() => window.dispatchEvent(new Event('mt-open-chat'))} className={item(false)}><Bot className="h-5 w-5" />Chat</button>
    </nav>
  )
}
