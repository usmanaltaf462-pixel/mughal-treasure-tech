export type AddrCheck = { ok: boolean; required: boolean; label: string }
export function checkAddress(address: string, city: string, phone: string): AddrCheck[] {
  const a = address.trim()
  const ph = String(phone).replace(/[\s-]/g, '')
  return [
    { ok: /^(?:\+?92|0)?3\d{9}$/.test(ph), required: true, label: 'Mobile number sahi hai (jaise 0300 1234567)' },
    { ok: a.length >= 20, required: true, label: 'Address kaafi tafseel se likha hai (kam az kam 20 huroof)' },
    { ok: /\d|house|ghar|makan|plot|flat|shop|dukan|office|building|villa|مکان|دکان/i.test(a), required: true, label: 'House / shop / plot number likha hai' },
    { ok: /\b(gali|galli|street|st\.?|road|rd\.?|block|sector|phase|lane|avenue|ave|chowk|market|bazaar|bazar|mohalla|moh)\b|گلی|محلہ|بلاک|سڑک/i.test(a), required: true, label: 'Gali / street / block / road likha hai' },
    { ok: !!city, required: true, label: 'City chuni hai' },
    { ok: /town|colony|society|nagar|abad|garden|park|housing|scheme|villas|village|gaon|pind|city|محلہ|ٹاؤن|کالونی/i.test(a), required: false, label: 'Area / town / society likhi hai' },
    { ok: /near|nazdeek|nazdik|qareeb|samne|samnay|opposite|bagal|behind|piche|masjid|mosque|school|hospital|chowk|stop|pulli|petrol|bank|dhaba|bakery|مسجد|اسکول/i.test(a), required: false, label: 'Koi nishani (landmark) likhi hai: masjid, school, chowk waghera' },
  ]
}

/** Tidy up a pasted address: short forms, spacing and commas. Never adds information. */
export const cleanAddress = (a: string) => a
  .replace(/\bqadry\b/gi, 'Qadri').replace(/\b(?:nazed|nazd|nazdeek)\b/gi, 'Near').replace(/\brailwaye\b/gi, 'Railway')
  .replace(/\bphatik\b/gi, 'Phatak').replace(/\bmuhala\b/gi, 'Mohalla').replace(/\ba(?:min|meen) pura\b/gi, 'Aminpura').replace(/\braiwand\b/gi, 'Raiwind')
  .replace(/\b(?:h\s*#|h\.?\s*no\.?|house\s*no\.?)\s*/gi, 'House ')
  .replace(/\b(?:st\s*#|st\.?\s*no\.?)\s*/gi, 'Street ')
  .replace(/\s*\n+\s*/g, ', ')
  .replace(/\s*,[\s,]*/g, ', ')
  .replace(/\s{2,}/g, ' ')
  .replace(/^[,\s]+|[,\s]+$/g, '')

/** A short message asking the customer only for what is missing. */
export function askAddressText(name: string, address: string, city: string, phone: string) {
  const want: string[] = []
  const [ph, len, house, street, town, area, mark] = checkAddress(address, city, phone).map((c) => c.ok)
  if (!ph) want.push('Mobile number (03XX XXXXXXX)')
  if (!house) want.push('House / shop number')
  if (!street) want.push('Gali / street / block')
  if (!area) want.push('Area / town / society')
  if (!mark) want.push('Qareebi mashhoor jagah (masjid, school, chowk)')
  if (!town) want.push('City')
  if (!len && !want.length) want.push('Mukammal address')
  if (!want.length) return `Assalam o Alaikum ${name}! Barae meharbani address check kar ke CONFIRM likh dein:\n${address}, ${city}`
  return `Assalam o Alaikum ${name}! Parcel sahi jagah pohanchane ke liye ye bhej dein:\n${want.map((w, i) => `${i + 1}) ${w}`).join('\n')}${address ? `\n\nAbhi ye likha hai: ${address}, ${city}` : ''}`
}

export const mapsLink = (address: string, city: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([address, city, 'Pakistan'].filter(Boolean).join(', '))
