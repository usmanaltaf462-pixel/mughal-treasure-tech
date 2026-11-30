import { Bot, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { waLink } from '@/lib/site'

type Msg = { role: 'user' | 'assistant'; content: string }
const QUICK = ['Delivery kitne din mein hoti hai?', 'Cash on Delivery hai?', 'Return policy kya hai?', 'Order kaise karun?']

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
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const openIt = () => setOpen(true)
    window.addEventListener('mt-open-chat', openIt)
    return () => window.removeEventListener('mt-open-chat', openIt)
  }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy, open])

  async function send(q: string) {
    const content = q.trim()
    if (!content || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content }]
    setMsgs(next); setText(''); setBusy(true)
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: next }) })
      const d = await r.json()
      setMsgs([...next, { role: 'assistant', content: d.reply || d.error || 'Dobara try karein.' }])
    } catch {
      setMsgs([...next, { role: 'assistant', content: 'Internet ka masla lag raha hai. Dobara try karein ya WhatsApp par poochein.' }])
    }
    setBusy(false)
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
        <div className="fixed inset-x-3 bottom-3 z-40 flex h-[72vh] max-h-[620px] flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl sm:inset-x-auto sm:left-4 sm:w-[380px]">
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <div>
              <p className="font-bold leading-tight">Mughal Treasure Tech</p>
              <p className="text-xs text-white/70">AI madadgar · galti ho sakti hai</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Band karein"><X className="h-6 w-6" /></button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-cream/40 p-3 text-sm">
            <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm">
              Assalam o Alaikum! Main products, delivery, qeemat ya order ke baare mein aap ki madad kar sakta hoon. Apna phone number ya address yahan na likhein.
            </div>
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {QUICK.map((q) => (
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
            <div ref={end} />
          </div>
          <div className="border-t border-black/10 bg-white p-2">
            <div className="flex gap-2">
              <input
                value={text}
                maxLength={500}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') send(text) }}
                placeholder="Apna sawal likhein…"
                className="min-w-0 flex-1 rounded-full border border-black/15 px-4 py-2.5 text-base"
              />
              <button type="button" disabled={busy || !text.trim()} onClick={() => send(text)} aria-label="Bhejein" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-500 text-white disabled:opacity-50"><Send className="h-5 w-5" /></button>
            </div>
            <a href={waLink()} target="_blank" rel="noreferrer" className="mt-2 block text-center text-xs font-semibold text-[#128c4a]">Insaan se baat karni hai? WhatsApp par rabta karein</a>
          </div>
        </div>
      )}
    </>
  )
}
