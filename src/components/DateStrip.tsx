import { useEffect, useState } from 'react'
import { DEFAULT_HIJRI_OFFSET, desiDate, gregorianUrdu, hijriText, pakistanYMD } from '@/lib/calendar'

/** Small strip at the top of the home page: weekday + date, Islamic date and desi (Punjabi) date. */
export function DateStrip() {
  const [now, setNow] = useState<Date | null>(null)
  const [offset, setOffset] = useState(DEFAULT_HIJRI_OFFSET)
  useEffect(() => {
    setNow(new Date())
    fetch('/api/site-settings').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && typeof d.hijriOffset === 'number') setOffset(d.hijriOffset) }).catch(() => {})
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])
  // Rendered after load only, so the page built at deploy time never shows an old date.
  if (!now) return <div className="mx-auto h-[64px] max-w-7xl px-2 sm:px-4" aria-hidden />
  const { y, m, d } = pakistanYMD(now)
  const g = gregorianUrdu(now)
  const desi = desiDate(y, m, d)
  const hijri = hijriText(now, offset)
  const cell = 'min-w-0 px-2 py-1.5'
  return (
    <section className="mx-auto max-w-7xl px-2 sm:px-4" aria-label="Aaj ki tareekh">
      <div dir="rtl" className="urdu grid grid-cols-[1.35fr_1fr_0.8fr] divide-x divide-x-reverse divide-orange-100 overflow-hidden rounded-xl bg-white text-center shadow-sm ring-1 ring-orange-100">
        <div className={cell}>
          <p className="text-[11px] leading-5 text-brand-600">{g.weekday}</p>
          <p className="text-sm font-bold leading-7 text-ink sm:text-base">{g.date}</p>
        </div>
        {hijri && (
          <div className={cell}>
            <p className="text-[11px] leading-5 text-brand-600">اسلامی تاریخ</p>
            <p className="text-sm font-bold leading-7 text-ink sm:text-base">{hijri}</p>
          </div>
        )}
        <div className={cell}>
          <p className="text-[11px] leading-5 text-brand-600">دیسی (پنجابی)</p>
          <p className="text-sm font-bold leading-7 text-ink sm:text-base">{desi.day} {desi.month}</p>
        </div>
      </div>
    </section>
  )
}
