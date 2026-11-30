export function Logo({ light = false, onBrand = false }: { light?: boolean; onBrand?: boolean }) {
  const white = light || onBrand
  return (
    <span className="flex items-center gap-2.5">
      <span className={`grid shrink-0 place-items-center ${white ? 'rounded-xl bg-white p-1' : ''}`}>
        <img src="/logo.webp" alt="Mughal Treasure Tech logo" width={44} height={44} className="h-11 w-11 object-contain" />
      </span>
      <span className="leading-none">
        <span className={`block font-display text-lg sm:text-xl font-bold tracking-tight ${white ? 'text-white' : 'text-ink'}`}>
          Mughal <span className={onBrand ? 'text-yellow-200' : 'text-brand-500'}>Treasure</span> Tech
        </span>
        <span className={`urdu block text-[11px] leading-[1.6] ${white ? 'text-white/80' : 'text-ink/50'}`}>مغل ٹریژر ٹیک</span>
      </span>
    </span>
  )
}
