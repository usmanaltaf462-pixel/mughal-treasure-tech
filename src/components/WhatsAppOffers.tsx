import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { waLink } from '@/lib/site'

export function WhatsAppOffers() {
  const [phone, setPhone] = useState('')
  const [ok, setOk] = useState(false)
  const [consent, setConsent] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true); setMsg('')
    try {
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone, consent }) })
      const d = await r.json()
      if (!r.ok) setMsg(d.error || 'Number save nahi hua.')
      else setOk(true)
    } catch { setMsg('Internet check karein aur dobara try karein.') }
    setBusy(false)
  }

  return (
    <section className="mx-auto max-w-7xl px-2 sm:px-4">
      <div className="rounded-2xl border border-orange-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#25D366] text-white"><MessageCircle className="h-6 w-6" /></span>
          <div>
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">WhatsApp par offers paayein</h2>
            <p className="urdu text-sm text-ink/60">نئے آفرز اور پروڈکٹس کی خبر سب سے پہلے</p>
          </div>
        </div>
        {ok ? (
          <div className="mt-4 space-y-3">
            <p className="font-semibold text-green-700">Shukriya! Aap ka number save ho gaya. Naye offers aap ko WhatsApp par milenge.</p>
            <a href={waLink('Assalam o Alaikum! Mujhe offers ki khabar chahiye.')} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white">Hamara WhatsApp chat kholein</a>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              maxLength={16}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Apna WhatsApp number (03XX XXXXXXX)"
              className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base"
            />
            <label className="flex items-start gap-2 text-xs text-ink/70">
              <input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>Main WhatsApp par offers aur naye products ki khabar lene ki ijazat deta/deti hoon. Jab chahun STOP likh kar band kar sakta/sakti hoon.</span>
            </label>
            <button type="button" disabled={busy || !consent || phone.replace(/\D/g, '').length < 10} onClick={submit} className="w-full rounded-full bg-brand-500 px-6 py-3 font-semibold text-white disabled:opacity-50 sm:w-auto">
              {busy ? 'Save ho raha hai…' : 'Offers paayein'}
            </button>
            {msg && <p className="text-sm text-red-600">{msg}</p>}
          </div>
        )}
      </div>
    </section>
  )
}
