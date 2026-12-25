/** Dates shown on the home page: weekday, Gregorian, Islamic (Hijri) and the desi / Punjabi month. All in Pakistan time. */
export const DEFAULT_HIJRI_OFFSET = -1  // Pakistan usually starts months a day after Saudi (Umm al-Qura); the owner can adjust it in admin.

const TZ = 'Asia/Karachi'
const DESI_MONTHS = ['چیت', 'ویساکھ', 'جیٹھ', 'ہاڑ', 'ساون', 'بھادوں', 'اسو', 'کتک', 'مگھر', 'پوہ', 'ماگھ', 'پھاگن']
// Month, day on which each desi month starts (Chet … Phagan). The traditional sankranti can differ by a day from year to year.
const DESI_STARTS: Array<[number, number]> = [[3, 14], [4, 14], [5, 15], [6, 15], [7, 16], [8, 16], [9, 15], [10, 15], [11, 14], [12, 14], [1, 13], [2, 12]]

export function pakistanYMD(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return { y: get('year'), m: get('month'), d: get('day') }
}

export function desiDate(y: number, m: number, d: number) {
  const cur = m * 100 + d
  const starts = DESI_STARTS.map(([mm, dd], idx) => ({ idx, mm, dd, key: mm * 100 + dd }))
  let best = starts.filter((s) => s.key <= cur).sort((a, b) => b.key - a.key)[0]
  let startYear = y
  if (!best) { best = starts[9]; startYear = y - 1 }  // before 13 January: still Poh of the year before
  const day = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(startYear, best.mm - 1, best.dd)) / 864e5) + 1
  return { day, month: DESI_MONTHS[best.idx] }
}

export function hijriText(now: Date, offsetDays: number) {
  try {
    const shifted = new Date(now.getTime() + offsetDays * 864e5)
    return new Intl.DateTimeFormat('ur-PK-u-ca-islamic-umalqura-nu-latn', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(shifted).replace('ہجری', 'ھ')
  } catch {
    return ''
  }
}

export function gregorianUrdu(now: Date) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ur-PK-u-nu-latn', { timeZone: TZ, ...o }).format(now)
  return { weekday: f({ weekday: 'long' }), date: f({ day: 'numeric', month: 'long', year: 'numeric' }).replace(/،/g, '') }
}
