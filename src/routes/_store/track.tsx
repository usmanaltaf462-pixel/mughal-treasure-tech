import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageShell } from '@/components/PageShell'
import { waLink } from '@/lib/site'

export const Route = createFileRoute('/_store/track')({
  validateSearch: (s: Record<string, unknown>): { id?: string } => ({ id: typeof s.id === 'string' ? s.id : undefined }),
  head: () => ({ meta: [{ title: 'Track Order | Mughal Treasure Tech' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: Track,
})

const STEPS = [
  ['new', 'Order mil gaya'],
  ['confirmed', 'Order confirm ho gaya'],
  ['packed', 'Pack ho gaya'],
  ['dispatched', 'PostEx se dispatch ho gaya'],
  ['delivered', 'Deliver ho gaya'],
] as const

const REQ_TYPES: Array<[string, string]> = [
  ['damaged', 'Saman kharab / toota hua mila'], ['wrong', 'Galat item aaya'], ['return', 'Return / exchange karna hai'], ['late', 'Delivery mein der ho gayi'], ['other', 'Koi aur masla'],
]
const REQ_STATUS: Record<string, string> = { new: 'Mil gayi', review: 'Jaanch ho rahi hai', approved: 'Manzoor ✅', rejected: 'Manzoor nahi ho saki', done: 'Mukammal ✅' }

/** Resize a photo in the browser so it stays well under the server limit. */
function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height))
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      let q = 0.72; let out = c.toDataURL('image/jpeg', q)
      while (out.length > 280000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q) }
      URL.revokeObjectURL(url); out.length > 290000 ? reject(new Error('big')) : resolve(out)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad')) }
    img.src = url
  })
}

function RequestBox({ orderId, phone, status }: { orderId: string; phone: string; status: string }) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState('damaged')
  const [details, setDetails] = useState('')
  const [photo, setPhoto] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<{ id: string; dup?: boolean } | null>(null)
  const [list, setList] = useState<any[]>([])
  const load = () => fetch('/api/request-list', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId, phone }) }).then((r) => r.json()).then((d) => setList(d.list || [])).catch(() => {})
  useEffect(() => { load() }, [orderId])
  async function submit() {
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId, phone, type, details, photo }) })
      const d = await r.json()
      if (!r.ok) setErr(d.error || 'Kuch masla aa gaya.')
      else { setDone({ id: d.id, dup: d.duplicate }); setDetails(''); setPhoto(''); setOpen(false); load() }
    } catch { setErr('Internet check karein aur dobara try karein.') }
    setBusy(false)
  }
  const inp = 'w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-base'
  return (
    <div className="space-y-3 rounded-2xl bg-orange-50 p-4 text-sm">
      <p className="font-semibold text-ink">Koi masla hai? Return ya complaint</p>
      <p className="text-ink/70">Parcel milne ke 7 din ke andar bata dein. Return ke liye item unused aur original packing mein ho. Galat ya kharab item free replace hota hai.</p>
      {list.length > 0 && (
        <ul className="space-y-2">
          {list.map((x) => (
            <li key={x.id} className="rounded-xl bg-white p-3">
              <div className="font-semibold text-ink">{x.id} · {REQ_TYPES.find((t) => t[0] === x.type)?.[1] || 'Masla'}</div>
              <div className="text-ink/70">Halat: <b>{REQ_STATUS[x.status] || x.status}</b></div>
              {x.reply && <div className="mt-1 whitespace-pre-line rounded-lg bg-green-50 p-2 text-green-900">{x.reply}</div>}
            </li>
          ))}
        </ul>
      )}
      {done && (
        <div className="space-y-2 rounded-xl bg-green-50 p-3 text-green-900">
          <p className="font-semibold">{done.dup ? 'Aap ki request pehle se darj hai.' : 'Aap ki request mil gayi ✅'} Ticket: {done.id}</p>
          <p>Hum 24 ghante ke andar aap se rabta karein ge. Photo/video bhejni ho to WhatsApp par bhej dein.</p>
          <a className="inline-block rounded-full bg-[#25D366] px-5 py-2 font-semibold text-white" target="_blank" rel="noopener noreferrer" href={waLink(`Assalam o Alaikum! Meri request ${done.id} (Order ${orderId}). Photo/video bhej raha/rahi hoon.`)}>📲 WhatsApp par photo/video bhejein</a>
        </div>
      )}
      {!open ? (
        <button onClick={() => setOpen(true)} className="rounded-full border border-brand-500 px-5 py-2.5 font-semibold text-brand-600">{status === 'delivered' ? 'Return / Complaint darj karein' : 'Masla bataein'}</button>
      ) : (
        <div className="space-y-2">
          <select className={inp} value={type} onChange={(e) => setType(e.target.value)}>{REQ_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <textarea className={inp} rows={4} placeholder="Masla kya hai? Thori tafseel likhein (kam az kam 10 huroof)" value={details} onChange={(e) => setDetails(e.target.value)} />
          <label className="block text-ink/70">Photo (zaroori nahi, lekin jaldi hal mein madad karti hai)
            <input type="file" accept="image/*" className="mt-1 block" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setPhoto(await shrinkPhoto(f)) } catch { setPhoto(''); setErr('Photo lagne mein masla aaya, WhatsApp par bhej dein.') } }} />
          </label>
          {photo && <img src={photo} alt="" className="h-24 rounded-lg object-cover" />}
          {err && <p className="text-red-600">{err}</p>}
          <div className="flex gap-2">
            <button disabled={busy || details.trim().length < 10} onClick={submit} className="rounded-full bg-brand-500 px-6 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Bhej rahe hain…' : 'Request bhejein'}</button>
            <button onClick={() => setOpen(false)} className="rounded-full bg-black/5 px-5 py-2.5 font-semibold">Wapas</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Track() {
  const { id: initial } = Route.useSearch()
  const [id, setId] = useState(initial || '')
  const [phone, setPhone] = useState('')
  const [res, setRes] = useState<any>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function go() {
    setBusy(true); setErr(''); setRes(null)
    try {
      const r = await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: id.trim(), phone }) })
      const d = await r.json()
      if (!r.ok) setErr(d.error || 'Order nahi mila.')
      else setRes(d)
    } catch { setErr('Internet check karein aur dobara try karein.') }
    setBusy(false)
  }
  const idx = res ? STEPS.findIndex((x) => x[0] === res.status) : -1
  const inp = 'w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-base'
  return (
    <PageShell title="Track Your Order" ur="آرڈر ٹریک کریں">
      <p>Apna Order ID aur order mein likha hua phone number likhein.</p>
      <input className={inp} placeholder="Order ID (jaise MT-XXXXX)" value={id} onChange={(e) => setId(e.target.value)} />
      <input className={inp} inputMode="tel" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <button disabled={busy || !id || !phone} onClick={go} className="rounded-full bg-brand-500 px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Dekh rahe hain…' : 'Track karein'}</button>
      {err && <p className="text-red-600">{err}</p>}
      {res && (
        <div className="space-y-3 rounded-2xl border border-black/10 p-4">
          <div className="font-semibold text-ink">Order {res.id} · Rs {Number(res.total).toLocaleString()}</div>
          {res.status === 'cancelled' ? (
            <p className="font-semibold text-red-600">Ye order cancel ho chuka hai.</p>
          ) : (
            <ol className="space-y-2">
              {STEPS.map(([k, label], i) => (
                <li key={k} className={'flex items-center gap-3 ' + (i <= idx ? 'font-semibold text-ink' : 'text-ink/40')}>
                  <span className={'grid h-6 w-6 place-items-center rounded-full text-xs text-white ' + (i <= idx ? 'bg-green-600' : 'bg-black/20')}>{i <= idx ? '✓' : i + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
          )}
          {res.tracking && (
            <p>PostEx tracking number: <b className="text-ink">{res.tracking}</b> — <a className="text-brand-600 underline" href="https://postex.pk" target="_blank" rel="noopener noreferrer">postex.pk par track karein</a></p>
          )}
          <ul className="text-sm">{res.items.map((i: any, k: number) => <li key={k}>{i.name} × {i.qty}</li>)}</ul>
          {res.status !== 'cancelled' && <RequestBox orderId={res.id} phone={phone} status={res.status} />}
        </div>
      )}
    </PageShell>
  )
}
