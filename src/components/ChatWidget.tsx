import { useLocation, useNavigate } from '@tanstack/react-router'
import { Bot, Mic, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getProductBySlug } from '@/data/catalog'
import { storeOrder } from '@/lib/orders-local'
import type { PlacedOrder } from '@/lib/orders-local'
import { waLink } from '@/lib/site'

type Msg = { role: 'user' | 'assistant'; content: string }
type Draft = { name: string; phone: string; city: string; address: string; qty: number; productName: string; unit: number; subtotal: number; delivery: number; total: number }
const QUICK = ['Delivery kitne din mein hoti hai?', 'Cash on Delivery hai?', 'Return policy kya hai?', 'Order kaise karun?']
const QUICK_PRODUCT = ['Is ki qeemat kya hai?', 'Mujhe order karna hai', 'Delivery kitne din mein hoti hai?', 'Return policy kya hai?']
const money = (n: number) => 'Rs ' + Number(n).toLocaleString('en-PK')

function linkify(text: string) {
  return text.split(/(https?:\/\/[^\s)]+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noreferrer" className="break-all font-semibold text-brand-600 underline">{part.replace(/^https?:\/\//, '')}</a>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [placing, setPlacing] = useState(false)
  const [canVoice, setCanVoice] = useState(false)
  const [listening, setListening] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const pathname = useLocation({ select: (l) => l.pathname })
  const slug = pathname.startsWith('/product/') ? decodeURIComponent(pathname.split('/')[2] || '') : ''
  const product = slug ? getProductBySlug(slug) : undefined
  const orderMode = !!product

  useEffect(() => {
    const openIt = () => setOpen(true)
    window.addEventListener('mt-open-chat', openIt)
    setCanVoice(!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition))
    return () => window.removeEventListener('mt-open-chat', openIt)
  }, [])
  // A chat link (…/product/slug?chat=1) opens the assistant straight away.
  useEffect(() => { if (orderMode && new URLSearchParams(window.location.search).get('chat') === '1') setOpen(true) }, [slug])
  // New product page = fresh conversation.
  useEffect(() => { setMsgs([]); setDraft(null) }, [slug])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy, open, draft])

  async function send(q: string) {
    const content = q.trim()
    if (!content || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content }]
    setMsgs(next); setText(''); setBusy(true); setDraft(null)
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: next, ...(orderMode ? { product: slug } : {}) }) })
      const d = await r.json()
      setMsgs([...next, { role: 'assistant', content: d.reply || d.error || 'Dobara try karein.' }])
      if (d.draft) setDraft(d.draft)
    } catch {
      setMsgs([...next, { role: 'assistant', content: 'Internet ka masla lag raha hai. Dobara try karein ya WhatsApp par poochein.' }])
    }
    setBusy(false)
  }

  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR || listening || busy) return
    const rec = new SR()
    rec.lang = 'ur-PK'; rec.interimResults = false; rec.maxAlternatives = 1
    rec.onresult = (e: any) => { setListening(false); const t = e.results?.[0]?.[0]?.transcript; if (t) send(t) }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    setListening(true)
    try { rec.start() } catch { setListening(false) }
  }

  async function confirmOrder() {
    if (!draft || placing) return
    setPlacing(true)
    try {
      const r = await fetch('/api/chat-order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug, draft: { name: draft.name, phone: draft.phone, city: draft.city, address: draft.address, qty: draft.qty } }) })
      const d = await r.json()
      if (!r.ok || !d.order) throw new Error(d.error || 'Order nahi ho saka.')
      storeOrder(d.order as PlacedOrder)
      setOpen(false); setDraft(null); setMsgs([])
      navigate({ to: '/order/$orderId', params: { orderId: d.order.id } })
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', content: '⚠️ ' + (e instanceof Error ? e.message : 'Order nahi ho saka.') + ' Aap WhatsApp par bhi order de sakte hain: ' + waLink() }])
    }
    setPlacing(false)
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Sawal poochein (AI madadgar)"
          className="fixed bottom-24 left-4 z-30 hidden h-14 lg:flex lg:bottom-5 items-center gap-2 rounded-full bg-ink px-4 font-semibold text-white shadow-lg shadow-black/25 transition hover:scale-105"
        >
          <Bot className="h-6 w-6" />
          <span className="text-sm">Poochein</span>
        </button>
      )}
      {open && (
        <div className="fixed inset-x-3 bottom-3 z-40 flex h-[78vh] max-h-[660px] flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl sm:inset-x-auto sm:left-4 sm:w-[380px]">
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="font-bold leading-tight">Mughal Treasure Tech</p>
              <p className="truncate text-xs text-white/70">{orderMode ? `${product?.name.trim()} · AI madadgar` : 'AI madadgar · galti ho sakti hai'}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Band karein"><X className="h-6 w-6" /></button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-cream/40 p-3 text-sm">
            <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm">
              {orderMode
                ? <>Assalam o Alaikum! Main <b>{product?.name.trim()}</b> ke baare mein bata sakta hoon, aur yahin order bhi le sakta hoon. Order ke liye naam, phone, city aur address likhein ya 🎤 se bol dein. Aakhir mein aap khud "Confirm" dabayen ge.</>
                : 'Assalam o Alaikum! Main products, delivery, qeemat ya order ke baare mein aap ki madad kar sakta hoon. Apna phone number ya address yahan na likhein.'}
            </div>
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {(orderMode ? QUICK_PRODUCT : QUICK).map((q) => (
                  <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-brand-500 bg-white px-3 py-1.5 text-xs font-semibold text-brand-600">{q}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
                <div className={'max-w-[88%] whitespace-pre-line rounded-2xl p-3 shadow-sm ' + (m.role === 'user' ? 'rounded-tr-sm bg-brand-500 text-white' : 'rounded-tl-sm bg-white')}>{m.role === 'assistant' ? linkify(m.content) : m.content}</div>
              </div>
            ))}
            {busy && <div className="max-w-[60%] rounded-2xl rounded-tl-sm bg-white p-3 text-black/50 shadow-sm">Likh raha hoon…</div>}
            {draft && (
              <div className="rounded-2xl border-2 border-brand-500 bg-white p-3 shadow-sm">
                <p className="font-bold">Order ki tafseelat check karein</p>
                <p className="mt-1">{draft.productName.trim()} × {draft.qty} ({money(draft.unit)} each)</p>
                <p>{draft.name} · {draft.phone}</p>
                <p className="text-black/70">{draft.address}, {draft.city}</p>
                <p className="mt-1">Items {money(draft.subtotal)} + delivery {money(draft.delivery)} = <b>{money(draft.total)}</b> <span className="text-black/50">(Cash on Delivery)</span></p>
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={placing} onClick={confirmOrder} className="flex-1 rounded-full bg-brand-500 px-4 py-2.5 font-bold text-white disabled:opacity-60">{placing ? 'Order ho raha hai…' : '✅ Order confirm karein'}</button>
                  <button type="button" disabled={placing} onClick={() => setDraft(null)} className="rounded-full border border-black/15 px-4 py-2.5 font-semibold">Badlein</button>
                </div>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="border-t border-black/10 bg-white p-2">
            <div className="flex gap-2">
              <input
                value={text}
                maxLength={500}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') send(text) }}
                placeholder={listening ? 'Sun raha hoon… bolein' : orderMode ? 'Sawal ya order likhein…' : 'Apna sawal likhein…'}
                className="min-w-0 flex-1 rounded-full border border-black/15 px-4 py-2.5 text-base"
              />
              {canVoice && (
                <button type="button" disabled={busy} onClick={listen} aria-label="Bol kar likhein" className={'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-black/15 ' + (listening ? 'animate-pulse bg-red-500 text-white' : 'text-ink')}><Mic className="h-5 w-5" /></button>
              )}
              <button type="button" disabled={busy || !text.trim()} onClick={() => send(text)} aria-label="Bhejein" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-500 text-white disabled:opacity-50"><Send className="h-5 w-5" /></button>
            </div>
            <a href={waLink()} target="_blank" rel="noreferrer" className="mt-2 block text-center text-xs font-semibold text-[#128c4a]">Insaan se baat karni hai? WhatsApp par rabta karein</a>
          </div>
        </div>
      )}
    </>
  )
}
