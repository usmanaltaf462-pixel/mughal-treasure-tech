/** Dates shown on the home page: weekday, Gregorian, Islamic (Hijri) and the desi / Punjabi month. All in Pakistan time.
 *  Month and day names are written here (not taken from the browser), because some phones have incomplete Urdu calendar data. */
export const DEFAULT_HIJRI_OFFSET = -1  // Pakistan usually starts months a day after Saudi (Umm al-Qura); the owner can adjust it in admin.

const TZ = 'Asia/Karachi'
const WEEKDAYS_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ']
const MONTHS_UR = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر']
const HIJRI_MONTHS_UR = ['محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ']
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

/** Plain arithmetic Islamic calendar (works on every device; can differ by a day from the Saudi calendar). */
export function hijriTabular(y: number, m: number, d: number) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3
  const jd = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045
  const l = jd - 1948440 + 10632
  const n = Math.floor((l - 1) / 10631)
  const l2 = l - 10631 * n + 354
  const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238)
  const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29
  const month = Math.floor((24 * l3) / 709)
  return { y: 30 * n + j - 30, m: month, d: l3 - Math.floor((709 * month) / 24) }
}

/** Hijri day/month/year for a Pakistan calendar date moved by `offsetDays`. Uses the browser's Umm al-Qura data when it is complete, otherwise the arithmetic calendar. */
export function hijriParts(y: number, m: number, d: number, offsetDays: number) {
  const shifted = new Date(Date.UTC(y, m - 1, d + offsetDays, 12))
  const sy = shifted.getUTCFullYear(), sm = shifted.getUTCMonth() + 1, sd = shifted.getUTCDate()
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
    if (f.resolvedOptions().calendar === 'islamic-umalqura') {
      const parts = f.formatToParts(shifted)
      const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
      const r = { y: get('year'), m: get('month'), d: get('day') }
      if (r.y > 1400 && r.y < 1600 && r.m >= 1 && r.m <= 12 && r.d >= 1 && r.d <= 30) return r
    }
  } catch { /* use the arithmetic calendar below */ }
  return hijriTabular(sy, sm, sd)
}

export function hijriText(now: Date, offsetDays: number) {
  const { y, m, d } = pakistanYMD(now)
  const h = hijriParts(y, m, d, offsetDays)
  return `${h.d} ${HIJRI_MONTHS_UR[h.m - 1]} ${h.y} ھ`
}

export function gregorianUrdu(now: Date) {
  const { y, m, d } = pakistanYMD(now)
  return { weekday: WEEKDAYS_UR[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], date: `${d} ${MONTHS_UR[m - 1]} ${y}` }
}
