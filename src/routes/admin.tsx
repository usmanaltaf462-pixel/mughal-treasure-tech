import { useEffect, useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { SITE } from '@/lib/site'
import { HONEST_GRADES, pakistanCities } from '@/data/catalog'
import { DEFAULT_HIJRI_OFFSET, hijriText } from '@/lib/calendar'
import { askAddressText, checkAddress, cleanAddress, mapsLink } from '@/lib/address'

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: 'Admin — Mughal Treasure Tech' }, { name: 'robots', content: 'noindex,nofollow' }] }),
  component: Admin,
})

type P = Record<string, any>
const empty = { name: '', nameUr: '', shortDescription: '', description: '', highlights: '', botInfo: '' }

// ---------- Share card (WhatsApp Status / Facebook post) ----------
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
// Meta (Facebook / WhatsApp catalog) accepts only JPEG or PNG, at least 500x500: square white-background JPEG copy of a product's main photo.
async function metaJpegB64(src: string): Promise<string> {
  const im = await loadImg(src)
  const c = document.createElement('canvas'); c.width = 1000; c.height = 1000
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 1000)
  const k = 1000 / Math.max(im.naturalWidth, im.naturalHeight); const w = im.naturalWidth * k; const h = im.naturalHeight * k
  x.drawImage(im, (1000 - w) / 2, (1000 - h) / 2, w, h)
  return c.toDataURL('image/jpeg', 0.88).split(',')[1]
}
const metaImageName = (slug: string) => `meta-${slug.slice(0, 55).replace(/-+$/, '')}-${Date.now().toString(36).slice(-4)}`
function flashOn(p: P) { return !!p.flashPrice && !!p.flashEnds && new Date(p.flashEnds).getTime() > Date.now() }
function curPrice(p: P): number {
  if (flashOn(p) && Number(p.flashPrice) < Number(p.price)) return Number(p.flashPrice)
  return p.salePrice && Number(p.salePrice) < Number(p.price) ? Number(p.salePrice) : Number(p.price)
}
const money = (n: number) => 'Rs ' + Number(n).toLocaleString('en-PK')
type Fmt = 'square' | 'story'
const LAYOUT = {
  square: { W: 1080, H: 1080, hh: 110, photoY: 135, photoH: 500, photoW: 860, nameFont: 54, nameY: 692, nameLH: 62, priceFont: 100, priceY: 862, pillY: 886, pillH: 52, pillFont: 28, extraY: 0, footY: 980, footFont: 44 },
  story: { W: 1080, H: 1920, hh: 160, photoY: 210, photoH: 800, photoW: 900, nameFont: 76, nameY: 1125, nameLH: 90, priceFont: 150, priceY: 1400, pillY: 1440, pillH: 72, pillFont: 38, extraY: 1620, footY: 1740, footFont: 56 },
}
function rr(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath()
}
function wrapText(x: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = ''
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w
    if (x.measureText(t).width <= maxW || !cur) cur = t
    else { lines.push(cur); cur = w }
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); keep[maxLines - 1] = keep[maxLines - 1].replace(/\s+\S*$/, '') + '…'; return keep }
  return lines
}
async function makeCard(p: P, fmt: Fmt): Promise<Blob> {
  const L = LAYOUT[fmt]; const c = document.createElement('canvas'); c.width = L.W; c.height = L.H
  const x = c.getContext('2d')!; const cx = L.W / 2; const FONT = 'Arial, Helvetica, sans-serif'
  const bg = x.createLinearGradient(0, 0, 0, L.H); bg.addColorStop(0, '#fff7ed'); bg.addColorStop(1, '#ffe8cc'); x.fillStyle = bg; x.fillRect(0, 0, L.W, L.H)
  x.fillStyle = '#f47721'; x.fillRect(0, 0, L.W, L.hh)
  const r = L.hh * 0.36
  x.fillStyle = '#fff'; x.beginPath(); x.arc(L.hh * 0.62, L.hh / 2, r, 0, Math.PI * 2); x.fill()
  try { const lg = await loadImg('/logo.webp'); x.drawImage(lg, L.hh * 0.62 - r * 0.9, L.hh / 2 - r * 0.9, r * 1.8, r * 1.8) } catch { /* logo optional */ }
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'
  let hf = L.hh * 0.36; x.font = `800 ${hf}px ${FONT}`; const hx = L.hh * 1.15
  while (x.measureText('MUGHAL TREASURE TECH').width > L.W - hx - 30) { hf -= 2; x.font = `800 ${hf}px ${FONT}` }
  x.fillText('MUGHAL TREASURE TECH', hx, L.hh / 2)
  // photo card
  const px = (L.W - L.photoW) / 2
  x.save(); x.shadowColor = 'rgba(20,33,61,.25)'; x.shadowBlur = 40; x.shadowOffsetY = 12; x.fillStyle = '#fff'; rr(x, px, L.photoY, L.photoW, L.photoH, 36); x.fill(); x.restore()
  try {
    const im = await loadImg(p.images[0]); const pad = 26; const bw = L.photoW - pad * 2; const bh = L.photoH - pad * 2
    const k = Math.min(bw / im.naturalWidth, bh / im.naturalHeight); const w = im.naturalWidth * k; const h = im.naturalHeight * k
    x.save(); rr(x, px + 8, L.photoY + 8, L.photoW - 16, L.photoH - 16, 30); x.clip(); x.drawImage(im, px + (L.photoW - w) / 2, L.photoY + (L.photoH - h) / 2, w, h); x.restore()
  } catch { /* photo missing */ }
  const price = curPrice(p); const old = price < Number(p.price) ? Number(p.price) : 0
  if (old) {
    const off = Math.round((1 - price / old) * 100); const bw = L.W * 0.2; const bh = L.W * 0.075
    x.fillStyle = '#16a34a'; rr(x, px + L.photoW - bw - 24, L.photoY + 24, bw, bh, bh / 2); x.fill()
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 ${bh * 0.5}px ${FONT}`; x.fillText(`${off}% OFF`, px + L.photoW - bw / 2 - 24, L.photoY + 24 + bh / 2)
  }
  // name
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#14213d'; x.font = `800 ${L.nameFont}px ${FONT}`
  wrapText(x, String(p.name), L.W - 120, 2).forEach((ln, i) => x.fillText(ln, cx, L.nameY + i * L.nameLH))
  // price (and old price next to it)
  x.font = `900 ${L.priceFont}px ${FONT}`; const pt = money(price); const pw = x.measureText(pt).width
  let ow = 0; const of = L.priceFont * 0.42; const ot = old ? money(old) : ''
  if (old) { x.font = `700 ${of}px ${FONT}`; ow = x.measureText(ot).width + 28 }
  const sx = cx - (pw + ow) / 2
  x.textAlign = 'left'; x.fillStyle = '#f47721'; x.font = `900 ${L.priceFont}px ${FONT}`; x.fillText(pt, sx, L.priceY)
  if (old) { x.fillStyle = '#7a8497'; x.font = `700 ${of}px ${FONT}`; const ox = sx + pw + 28; x.fillText(ot, ox, L.priceY); x.fillRect(ox, L.priceY - of * 0.32, x.measureText(ot).width, 4) }
  // Cash on delivery pill
  x.textAlign = 'center'; x.textBaseline = 'middle'; const pillText = 'CASH ON DELIVERY  •  ALL OVER PAKISTAN'; x.font = `800 ${L.pillFont}px ${FONT}`
  const pwid = x.measureText(pillText).width + 60; x.fillStyle = '#14213d'; rr(x, cx - pwid / 2, L.pillY, pwid, L.pillH, L.pillH / 2); x.fill(); x.fillStyle = '#fff'; x.fillText(pillText, cx, L.pillY + L.pillH / 2 + 2)
  if (L.extraY) { x.fillStyle = '#14213d'; x.font = `700 40px ${FONT}`; x.fillText('Delivery 2–5 working days  •  7-day easy returns', cx, L.extraY) }
  // footer
  x.fillStyle = '#14213d'; x.fillRect(0, L.footY, L.W, L.H - L.footY)
  x.fillStyle = '#fff'; x.font = `800 ${L.footFont}px ${FONT}`; x.fillText(`Order on WhatsApp: ${SITE.phoneDisplay}`, cx, L.footY + (L.H - L.footY) / 2)
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Image nahi bani'))), 'image/jpeg', 0.92))
}
const blobToB64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b) })
// 1200x630 picture that WhatsApp / Facebook show as the link preview of a product.
async function makeOgCard(p: P, photoSrc: string): Promise<Blob> {
  const W = 1200, H = 630; const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d')!; const FONT = 'Arial, Helvetica, sans-serif'
  x.fillStyle = '#fff0e0'; x.fillRect(0, 0, W, H); x.fillStyle = '#f47721'; x.fillRect(0, 0, W, 96)
  x.fillStyle = '#fff'; x.beginPath(); x.arc(60, 48, 36, 0, Math.PI * 2); x.fill()
  try { const lg = await loadImg('/logo.webp'); x.drawImage(lg, 29, 17, 62, 62) } catch { /* logo optional */ }
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `800 38px ${FONT}`; x.fillText('MUGHAL TREASURE TECH', 118, 48)
  x.fillStyle = '#fff'; rr(x, 40, 128, 540, 420, 30); x.fill()
  try { const im = await loadImg(photoSrc); const k = Math.min(500 / im.naturalWidth, 380 / im.naturalHeight); const w = im.naturalWidth * k; const h = im.naturalHeight * k; x.drawImage(im, 40 + (540 - w) / 2, 128 + (420 - h) / 2, w, h) } catch { /* photo missing */ }
  x.fillStyle = '#14213d'; x.textBaseline = 'alphabetic'; x.font = `800 54px ${FONT}`
  let y = 190; wrapText(x, String(p.name), 560, 3).forEach((ln) => { x.fillText(ln, 620, y); y += 66 })
  x.font = `800 26px ${FONT}`; let pill = 'CASH ON DELIVERY  •  ALL OVER PAKISTAN'; if (x.measureText(pill).width + 50 > 560) pill = 'CASH ON DELIVERY  •  PAKISTAN'
  const pw = Math.min(560, x.measureText(pill).width + 50)
  x.fillStyle = '#14213d'; rr(x, 620, y + 20, pw, 54, 27); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pill, 620 + pw / 2, y + 47)
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#f47721'; x.font = `800 34px ${FONT}`; x.fillText('Order now on WhatsApp', 620, y + 120)
  x.fillStyle = '#14213d'; x.fillRect(0, 570, W, 60); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 34px ${FONT}`; x.fillText(`WhatsApp: ${SITE.phoneDisplay}`, W / 2, 600)
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Image nahi bani'))), 'image/jpeg', 0.9))
}

// ---------- Combo poster (one picture with all the products, like a restaurant deal poster) ----------
type ComboSpec = { title: string; names: string[]; imgs: string[]; price: number; regular: number; limited: boolean; look?: 'red' | 'clean' }

// ---------- "Clean" combo poster: big products together on a white background (premium brand-ad look) ----------
function spacedText(x: CanvasRenderingContext2D, text: string, cx: number, y: number, gap: number) {
  const chars = Array.from(text); const ws = chars.map((ch) => x.measureText(ch).width)
  let px = cx - (ws.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)) / 2; const al = x.textAlign; x.textAlign = 'left'
  chars.forEach((ch, i) => { x.fillText(ch, px, y); px += ws[i] + gap }); x.textAlign = al
}
function crescent(x: CanvasRenderingContext2D, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, color: string) {
  x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.quadraticCurveTo(cx + w, cy + w * 0.7, x0, y0); x.closePath(); x.fillStyle = color; x.fill()
}
/** Photos with a (near) white background get a real transparent background so they float on the poster; others become framed cards. */
async function prepPhoto(src: string) {
  const im = await loadImg(src); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight
  const g = c.getContext('2d')!; g.drawImage(im, 0, 0)
  const W = c.width; const H = c.height; const b = Math.max(4, Math.round(Math.min(W, H) * 0.03))
  const corner = (x0: number, y0: number) => { const d = g.getImageData(x0, y0, b, b).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += Math.min(d[i], d[i + 1], d[i + 2]); return t / (d.length / 4) }
  const white = [corner(0, 0), corner(W - b, 0), corner(0, H - b), corner(W - b, H - b)].every((v) => v >= 228)
  if (white) {
    const id = g.getImageData(0, 0, W, H); const d = id.data; const N = W * H; const bgm = new Uint8Array(N); const stack: number[] = []
    const push = (p: number) => { if (!bgm[p] && Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) >= 228) { bgm[p] = 1; stack.push(p) } }
    for (let xx = 0; xx < W; xx++) { push(xx); push((H - 1) * W + xx) }
    for (let yy = 0; yy < H; yy++) { push(yy * W); push(yy * W + W - 1) }
    while (stack.length) { const p = stack.pop() as number; const xx = p % W; if (xx > 0) push(p - 1); if (xx < W - 1) push(p + 1); if (p >= W) push(p - W); if (p < N - W) push(p + W) }
    for (let p = 0; p < N; p++) {
      if (bgm[p]) { d[p * 4 + 3] = 0; continue }
      const xx = p % W
      if ((xx > 0 && bgm[p - 1]) || (xx < W - 1 && bgm[p + 1]) || (p >= W && bgm[p - W]) || (p < N - W && bgm[p + W])) { if (Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > 190) d[p * 4 + 3] = 110 }
    }
    g.putImageData(id, 0, 0)
  }
  return { c, white }
}
async function makeComboClean(s: ComboSpec, fmt: Fmt): Promise<Blob> {
  const story = fmt === 'story'; const W = 1080; const H = story ? 1920 : 1080
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const x = cv.getContext('2d')!; const FONT = 'Arial, Helvetica, sans-serif'; const NAVY = '#14213d'; const ORANGE = '#f97316'
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H)
  // brand-colour swooshes (decoration)
  const sy = story ? 120 : 70
  crescent(x, -20, sy + 10, 90, sy - 70, 250, sy + 20, -55, ORANGE); crescent(x, 10, sy + 70, 100, sy - 5, 215, sy + 70, -35, '#b0124a')
  crescent(x, W + 20, sy + 10, W - 90, sy - 70, W - 250, sy + 20, 55, '#b0124a'); crescent(x, W - 10, sy + 70, W - 100, sy - 5, W - 215, sy + 70, 35, '#fbbf24')
  // header
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'
  x.fillStyle = NAVY; x.font = `800 ${story ? 34 : 26}px ${FONT}`; spacedText(x, 'MUGHAL TREASURE TECH', W / 2, story ? 120 : 62, 6)
  x.fillStyle = ORANGE; x.font = `900 ${story ? 38 : 30}px ${FONT}`; spacedText(x, 'SPECIAL COMBO DEAL', W / 2, story ? 190 : 116, 8)
  let fs = story ? 104 : 84; let lines: string[] = []
  for (; fs >= 44; fs -= 6) { x.font = `900 ${fs}px ${FONT}`; lines = wrapText(x, s.title.toUpperCase(), W - 140, 9); if (lines.length <= 2 && lines.every((l) => x.measureText(l).width <= W - 140)) break }
  x.fillStyle = NAVY; lines.slice(0, 2).forEach((ln, i) => x.fillText(ln, W / 2, (story ? 320 : 205) + i * fs * 1.04))
  // product cluster
  const n = Math.min(4, s.imgs.length); const photos = await Promise.all(s.imgs.slice(0, n).map((u) => prepPhoto(u).catch(() => null)))
  type Slot = [number, number, number, number]  // cx, cy, box, draw order
  let slots: Slot[]
  if (!story) slots = n === 2 ? [[330, 565, 470, 0], [750, 545, 470, 1]] : n === 3 ? [[205, 590, 400, 0], [875, 590, 400, 1], [540, 555, 500, 2]] : [[175, 565, 330, 0], [425, 545, 330, 1], [675, 565, 330, 2], [925, 545, 330, 3]]
  else slots = n === 2 ? [[500, 830, 640, 0], [580, 1340, 640, 1]] : n === 3 ? [[300, 1290, 480, 0], [780, 1290, 480, 1], [540, 790, 560, 2]] : [[300, 800, 480, 0], [780, 800, 480, 1], [300, 1300, 480, 2], [780, 1300, 480, 3]]
  const order = slots.map((sl, i) => ({ sl, i })).sort((a, b) => a.sl[3] - b.sl[3])
  for (const { sl, i } of order) {
    const ph = photos[i]; if (!ph) continue
    const [cx, cy, box] = sl; x.save(); x.translate(cx, cy)
    if (ph.white) {
      x.save(); x.translate(0, box * 0.41); x.scale(1, 0.13); const sg = x.createRadialGradient(0, 0, 2, 0, 0, box * 0.42); sg.addColorStop(0, 'rgba(20,33,61,0.30)'); sg.addColorStop(1, 'rgba(20,33,61,0)'); x.fillStyle = sg; x.beginPath(); x.arc(0, 0, box * 0.42, 0, Math.PI * 2); x.fill(); x.restore()
      const k = box / Math.max(ph.c.width, ph.c.height); const w = ph.c.width * k; const h = ph.c.height * k; x.drawImage(ph.c, -w / 2, -h / 2 - box * 0.02, w, h)
    } else {
      x.rotate(i % 2 ? 0.045 : -0.045); const bx = box * 0.9
      x.shadowColor = 'rgba(20,33,61,0.35)'; x.shadowBlur = 36; x.shadowOffsetY = 14; x.fillStyle = '#fff'; rr(x, -bx / 2, -bx / 2, bx, bx, 40); x.fill(); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0
      x.beginPath(); rr(x, -bx / 2 + 10, -bx / 2 + 10, bx - 20, bx - 20, 32); x.clip()
      const k = Math.max((bx - 20) / ph.c.width, (bx - 20) / ph.c.height); const w = ph.c.width * k; const h = ph.c.height * k; x.drawImage(ph.c, -w / 2, -h / 2, w, h)
    }
    x.restore()
  }
  // SAVE sticker
  const save = s.regular - s.price
  if (save > 0) {
    const sr = story ? 105 : 88; const sx = W - 135; const sy2 = story ? 560 : 395
    x.save(); x.translate(sx, sy2); x.rotate(-0.2); x.beginPath(); x.arc(0, 0, sr, 0, Math.PI * 2); x.fillStyle = ORANGE; x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke()
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 ${story ? 34 : 28}px ${FONT}`; x.fillText('SAVE', 0, -sr * 0.1)
    let sf = story ? 44 : 36; x.font = `900 ${sf}px ${FONT}`; const st = 'Rs ' + save.toLocaleString('en-PK'); while (x.measureText(st).width > sr * 1.6 && sf > 20) { sf -= 2; x.font = `900 ${sf}px ${FONT}` }
    x.fillText(st, 0, sr * 0.4); x.restore()
  }
  // names under the cluster
  x.textAlign = 'center'; x.fillStyle = '#5b6478'; x.font = `700 ${story ? 30 : 26}px ${FONT}`
  const nl = wrapText(x, s.names.slice(0, n).join('  +  '), W - 120, 2); const ny = story ? 1594 : 828
  nl.forEach((ln, i) => x.fillText(ln, W / 2, ny + i * (story ? 36 : 32)))
  // price pill + order block
  const rowY = story ? 1668 : 872; const rowH = story ? 118 : 108
  const pg = x.createLinearGradient(50, rowY, 560, rowY); pg.addColorStop(0, '#f97316'); pg.addColorStop(1, '#ea580c'); x.fillStyle = pg; rr(x, 50, rowY, 510, rowH, rowH / 2); x.fill()
  x.textAlign = 'left'; x.fillStyle = '#ffe9d2'; x.font = `800 24px ${FONT}`; x.fillText('ONLY', 92, rowY + 32)
  x.fillStyle = '#fff'; const pf = story ? 72 : 64; x.font = `900 ${pf}px ${FONT}`; const pt = 'Rs ' + s.price.toLocaleString('en-PK'); x.fillText(pt, 92, rowY + rowH - 16)
  if (save > 0) {
    const old = 'Rs ' + s.regular.toLocaleString('en-PK'); x.font = `700 26px ${FONT}`; const ow = x.measureText(old).width; const pw = (() => { x.font = `900 ${pf}px ${FONT}`; return x.measureText(pt).width })()
    if (92 + pw + 16 < 530 - ow) { x.font = `700 26px ${FONT}`; x.fillStyle = '#ffe9d2'; x.textAlign = 'right'; x.fillText(old, 530, rowY + rowH - 26); x.fillRect(530 - ow, rowY + rowH - 35, ow, 3); x.textAlign = 'left' }
  }
  x.fillStyle = NAVY; rr(x, 590, rowY, 440, rowH, rowH / 2); x.fill()
  x.textAlign = 'center'; x.fillStyle = '#fbbf24'; x.font = `900 24px ${FONT}`; spacedText(x, s.limited ? 'LIMITED OFFER - ORDER NOW' : 'ORDER NOW', 810, rowY + 36, 2)
  x.fillStyle = '#fff'; x.font = `900 ${story ? 54 : 50}px ${FONT}`; x.fillText(SITE.phoneDisplay, 810, rowY + rowH - 22)
  // trust box
  const ty = rowY + rowH + 22; const th = 58
  x.fillStyle = '#fff'; rr(x, 50, ty, 980, th, 18); x.fill(); x.lineWidth = 2; x.strokeStyle = '#d7dbe6'; x.stroke()
  const items = ['Jo dikhaya wohi milay ga', '7-Day Easy Return', 'Cash on Delivery']; x.font = `800 22px ${FONT}`
  items.forEach((t, i) => {
    const cx = 50 + 980 * ((i * 2 + 1) / 6); const tw = x.measureText(t).width; const total = 32 + tw; const left = cx - total / 2
    x.beginPath(); x.arc(left + 13, ty + th / 2, 13, 0, Math.PI * 2); x.fillStyle = ORANGE; x.fill()
    x.beginPath(); x.moveTo(left + 7, ty + th / 2); x.lineTo(left + 12, ty + th / 2 + 5); x.lineTo(left + 20, ty + th / 2 - 5); x.lineWidth = 3.5; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke()
    x.fillStyle = NAVY; x.textAlign = 'left'; x.fillText(t, left + 32, ty + th / 2 + 8)
  })
  return await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Image nahi bani'))), 'image/jpeg', 0.92))
}
async function makeComboPoster(s: ComboSpec, fmt: Fmt): Promise<Blob> {
  if (s.look === 'clean') return makeComboClean(s, fmt)
  const story = fmt === 'story'; const W = 1080, H = story ? 1920 : 1080
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d')!; const FONT = 'Arial, Helvetica, sans-serif'
  const bandTop = H - (story ? 330 : 300)
  const g = x.createLinearGradient(0, 0, 0, bandTop); g.addColorStop(0, '#b21a1a'); g.addColorStop(1, '#6b0f0f'); x.fillStyle = g; x.fillRect(0, 0, W, H)
  const rg = x.createRadialGradient(W / 2, bandTop * 0.45, 40, W / 2, bandTop * 0.45, W * 0.8); rg.addColorStop(0, 'rgba(255,255,255,0.16)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, bandTop)
  x.fillStyle = '#fbbf24'; x.fillRect(0, bandTop, W, H - bandTop)
  // header: brand, "Special Combo Deal", title
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'
  const top = story ? 120 : 62
  x.fillStyle = '#fff'; x.font = `800 ${story ? 40 : 32}px ${FONT}`; x.fillText('MUGHAL TREASURE TECH', W / 2, top)
  x.fillStyle = '#fbbf24'; x.font = `italic 800 ${story ? 84 : 60}px Georgia, 'Times New Roman', serif`; x.fillText('Special Combo Deal', W / 2, top + (story ? 110 : 72))
  let fs = story ? 108 : 80; let lines: string[] = []
  for (; fs >= 44; fs -= 6) { x.font = `900 ${fs}px ${FONT}`; lines = wrapText(x, s.title.toUpperCase(), W - 140, 9); if (lines.length <= 2 && lines.every((l) => x.measureText(l).width <= W - 140)) break }
  x.fillStyle = '#fff'; lines.slice(0, 2).forEach((ln, i) => x.fillText(ln, W / 2, top + (story ? 240 : 156) + i * fs * 1.02))
  // product circles
  const n = Math.min(4, s.imgs.length); const cy = 520
  let pos: Array<[number, number, number]>
  if (!story) pos = n === 2 ? [[320, cy, 165], [760, cy, 165]] : n === 3 ? [[200, cy, 150], [540, cy, 150], [880, cy, 150]] : [[165, cy, 115], [415, cy, 115], [665, cy, 115], [915, cy, 115]]
  else pos = n === 2 ? [[540, 750, 190], [540, 1260, 190]] : n === 3 ? [[290, 750, 180], [790, 750, 180], [540, 1260, 180]] : [[290, 750, 180], [790, 750, 180], [290, 1260, 180], [790, 1260, 180]]
  for (let i = 0; i < n; i++) {
    const [cx, py, r] = pos[i]
    x.beginPath(); x.arc(cx, py, r + 14, 0, Math.PI * 2); x.fillStyle = '#fbbf24'; x.fill()
    x.beginPath(); x.arc(cx, py, r + 5, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill()
    try {
      const im = await loadImg(s.imgs[i]); x.save(); x.beginPath(); x.arc(cx, py, r, 0, Math.PI * 2); x.clip()
      const k = Math.max((2 * r) / im.naturalWidth, (2 * r) / im.naturalHeight); const w = im.naturalWidth * k; const h = im.naturalHeight * k
      x.drawImage(im, cx - w / 2, py - h / 2, w, h); x.restore()
    } catch { /* photo missing */ }
    const bw = Math.min(2 * r + 70, story ? 420 : 330); const bh = 84; const by = py + r + 28
    x.fillStyle = '#fff'; rr(x, cx - bw / 2, by, bw, bh, 22); x.fill()
    x.fillStyle = '#1f1f1f'; x.font = `800 ${story ? 32 : 28}px ${FONT}`; x.textBaseline = 'middle'
    const ls = wrapText(x, s.names[i] || '', bw - 24, 2); const lh = story ? 36 : 32
    ls.forEach((ln, j) => x.fillText(ln, cx, by + bh / 2 + (j - (ls.length - 1) / 2) * lh))
    x.textBaseline = 'alphabetic'
    if (n === 2 && !story && i === 0) { x.fillStyle = '#fbbf24'; x.font = `900 90px ${FONT}`; x.textBaseline = 'middle'; x.fillText('+', 540, py); x.textBaseline = 'alphabetic' }
  }
  // "SAVE" sticker
  const save = s.regular - s.price
  if (save > 0) {
    const sr = story ? 100 : 80; const sx = W - 130; const sy = story ? 610 : 385
    x.save(); x.translate(sx, sy); x.rotate(-0.2); x.beginPath(); x.arc(0, 0, sr, 0, Math.PI * 2); x.fillStyle = '#fbbf24'; x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke()
    x.fillStyle = '#7f1d1d'; x.textAlign = 'center'; x.font = `900 ${story ? 34 : 28}px ${FONT}`; x.fillText('SAVE', 0, -sr * 0.12)
    let sf = story ? 44 : 36; x.font = `900 ${sf}px ${FONT}`; const st = 'Rs ' + save.toLocaleString('en-PK'); while (x.measureText(st).width > sr * 1.6 && sf > 20) { sf -= 2; x.font = `900 ${sf}px ${FONT}` }
    x.fillText(st, 0, sr * 0.38); x.restore()
  }
  // bottom band: order info (left), price badge (right)
  const by0 = bandTop + 60
  x.textAlign = 'left'; x.fillStyle = '#b91c1c'; rr(x, 60, by0, 250, 56, 28); x.fill()
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 30px ${FONT}`; x.fillText('ORDER NOW', 185, by0 + 29)
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#7f1d1d'; x.font = `900 56px ${FONT}`; x.fillText(SITE.phoneDisplay, 60, by0 + 120)
  x.font = `900 30px ${FONT}`; x.fillText('Jo dikhaya wohi milay ga', 60, by0 + 166)
  x.font = `800 26px ${FONT}`; x.fillText('7-Day Easy Return  •  Cash on Delivery', 60, by0 + 204)
  const bx = W - 360; const bhh = 180
  x.fillStyle = '#991b1b'; rr(x, bx, by0, 330, bhh, 28); x.fill()
  x.textAlign = 'center'; x.fillStyle = '#fbbf24'; x.font = `800 30px ${FONT}`; x.fillText('ONLY', bx + 165, by0 + 42)
  let pf = 88; x.font = `900 ${pf}px ${FONT}`; const pt = s.price.toLocaleString('en-PK'); while (x.measureText(pt).width > 290 && pf > 40) { pf -= 4; x.font = `900 ${pf}px ${FONT}` }
  x.fillStyle = '#fff'; x.fillText(pt, bx + 165, by0 + 122)
  x.fillStyle = '#fbbf24'; x.font = `800 26px ${FONT}`; x.fillText('RUPEES', bx + 165, by0 + 166)
  x.fillStyle = '#fff'; rr(x, bx, by0 + bhh + 12, 330, 40, 20); x.fill()
  x.fillStyle = '#b91c1c'; x.textBaseline = 'middle'; x.font = `900 22px ${FONT}`; x.fillText(s.limited ? 'LIMITED TIME OFFER' : 'SPECIAL OFFER', bx + 165, by0 + bhh + 33)
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Image nahi bani'))), 'image/jpeg', 0.92))
}

function makeCaption(p: P) {
  const price = curPrice(p); const old = price < Number(p.price) ? Number(p.price) : 0
  return [
    `🔥 ${p.name}`, p.shortDescription ? `✨ ${p.shortDescription}` : '',
    `💰 Price: ${money(price)}${old ? ` (pehle ${money(old)})` : ''}`,
    ...(flashOn(p) ? ['⚡ FLASH SALE — sirf kuch der ke liye, jaldi karein!'] : []),
    '✅ Jo dikhaya wohi milay ga', '🔁 7-Day Easy Return', '✅ Cash on Delivery — poore Pakistan mein', '🚚 Delivery 2–5 working days',
    `📲 Order karein WhatsApp par: ${SITE.phoneDisplay}`, `🛒 ${location.origin}/product/${p.slug}`,
  ].filter(Boolean).join('\n')
}

async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL('image/webp', 0.82)
}

// ---------- Product video (YouTube link or a small uploaded clip) ----------
type VFile = { b64: string; ext: 'mp4' | 'webm'; name: string; mb: string } | null
const MAX_VIDEO = 6 * 1024 * 1024
function ytId(u: string) {
  const m = u.trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/)
  return m ? m[1] : ''
}
function readVideo(f: File): Promise<VFile> {
  const ext = f.type === 'video/webm' || /\.webm$/i.test(f.name) ? 'webm' : f.type === 'video/mp4' || /\.mp4$/i.test(f.name) ? 'mp4' : ''
  if (!ext) return Promise.reject(new Error('Sirf MP4 ya WebM video chalti hai. (iPhone .mov ho to YouTube link istemal karein.)'))
  if (f.size > MAX_VIDEO) return Promise.reject(new Error(`Video ${(f.size / 1048576).toFixed(1)} MB hai. 6 MB se chhoti rakhein (15-20 second) ya YouTube link lagayen.`))
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res({ b64: String(r.result).split(',')[1], ext, name: f.name, mb: (f.size / 1048576).toFixed(1) })
    r.onerror = () => rej(new Error('Video parhi nahi ja saki'))
    r.readAsDataURL(f)
  })
}
/** Returns the value to store in product.video and adds an uploaded clip to `videos`. */
function resolveVideo(url: string, file: VFile, slug: string, videos: Record<string, string>): string | null {
  if (file) { videos[`public/vid/${slug}.${file.ext}`] = file.b64; return `/vid/${slug}.${file.ext}` }
  if (url.trim()) {
    const id = ytId(url)
    if (!id) throw new Error('YouTube link sahi nahi lagta. Poora link paste karein (youtube.com ya youtu.be).')
    return `https://www.youtube.com/watch?v=${id}`
  }
  return null
}
function VideoField({ url, setUrl, file, setFile, saved, onRemoveSaved, onError, inp }: {
  url: string; setUrl: (v: string) => void; file: VFile; setFile: (v: VFile) => void
  saved?: string | null; onRemoveSaved?: () => void; onError: (m: string) => void; inp: string
}) {
  return (
    <div className="space-y-2 rounded-xl border border-black/10 p-3">
      <div className="text-sm font-semibold">🎬 Product video (optional)</div>
      {saved && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-black/5 px-3 py-2 text-xs">
          <span className="min-w-0 truncate">Maujooda video: {saved}</span>
          {onRemoveSaved && <button type="button" className="shrink-0 font-semibold text-red-600" onClick={onRemoveSaved}>Hatayen</button>}
        </div>
      )}
      <input className={inp} inputMode="url" placeholder="YouTube link (youtube.com / youtu.be / shorts)" value={url} onChange={(e) => setUrl(e.target.value)} disabled={!!file} />
      <div className="text-center text-xs text-black/40">ya</div>
      <input type="file" accept="video/mp4,video/webm" onChange={(e) => {
        const f = e.target.files?.[0]; if (!f) return
        readVideo(f).then((v) => { setFile(v); setUrl('') }).catch((er: Error) => { e.target.value = ''; onError('❌ ' + er.message) })
      }} />
      {file && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs">
          <span className="min-w-0 truncate">✅ {file.name} ({file.mb} MB)</span>
          <button type="button" className="shrink-0 font-semibold text-red-600" onClick={() => setFile(null)}>Hatayen</button>
        </div>
      )}
      <p className="text-xs text-black/50">Chhoti video 6 MB tak (MP4/WebM, 15-20 second). Lambi video ke liye YouTube link behtar hai.</p>
    </div>
  )
}

// ---------- Dropship: supplier details + price (kept private in the database, never on the public site) ----------
type DsForm = { on: boolean; supplier: string; phone: string; link: string; cost: string; profit: string }
const emptyDs: DsForm = { on: false, supplier: '', phone: '', link: '', cost: '', profit: '' }
function DropshipFields({ v, set, onPrice, inp }: { v: DsForm; set: (v: DsForm) => void; onPrice: (n: number) => void; inp: string }) {
  const upd = (patch: Partial<DsForm>) => {
    const nv = { ...v, ...patch }; set(nv)
    const c = Number(nv.cost); if (c > 0 && nv.profit.trim() !== '' && Number(nv.profit) >= 0) onPrice(c + Number(nv.profit))
  }
  const cost = Number(v.cost) || 0; const profit = Number(v.profit) || 0
  return (
    <div className="space-y-2 rounded-xl border border-black/10 p-3">
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={v.on} onChange={(e) => set({ ...v, on: e.target.checked })} /> 📦 Dropship product (supplier se)</label>
      {v.on && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <input className={inp} placeholder="Supplier (jaise HHC)" value={v.supplier} onChange={(e) => upd({ supplier: e.target.value })} />
            <input className={inp} inputMode="tel" placeholder="Supplier WhatsApp (optional)" value={v.phone} onChange={(e) => upd({ phone: e.target.value })} />
          </div>
          <input className={inp} placeholder="Supplier ka product link ya code (optional)" value={v.link} onChange={(e) => upd({ link: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={inp} inputMode="numeric" placeholder="Supplier ki qeemat" value={v.cost} onChange={(e) => upd({ cost: e.target.value })} />
            <input className={inp} inputMode="numeric" placeholder="Aap ka munafa (Rs)" value={v.profit} onChange={(e) => upd({ profit: e.target.value })} />
          </div>
          {cost > 0 && v.profit.trim() !== '' && <p className="text-sm font-semibold text-green-700">Customer qeemat: Rs {(cost + profit).toLocaleString()} (upar Qeemat mein khud lag gayi)</p>}
          <p className="text-xs text-black/50">Supplier ki qeemat sirf admin mein dikhti hai, customer ko nahi.</p>
        </>
      )}
    </div>
  )
}

// ---------- Price Advisor: profit calculator (with damage, shipping, COD returns) + market price check ----------
type Adv = { qty: number; unit: number; inbound: number; damaged: number; other: number; courier: number; fee: number; ret: number; retCourier: number; ads: number; pack: number }
const FREE_DELIVERY_FROM = 5000
const advLanded = (a: Adv) => { const sell = a.qty - a.damaged; return sell > 0 ? (a.qty * a.unit + a.inbound + a.other) / sell : NaN }
/** Costs that every delivered order carries: courier out, share of COD returns, packing and ads (divided by the share that is delivered). */
const advFixed = (a: Adv) => { const p = Math.min(a.ret, 90) / 100; return (a.courier + p * (a.retCourier || a.courier) + a.pack + a.ads) / (1 - p) }
const advProfit = (a: Adv, price: number) => price + (price < FREE_DELIVERY_FROM ? a.fee : 0) - advLanded(a) - advFixed(a)
const advPrice = (a: Adv, target: number) => { const base = target + advLanded(a) + advFixed(a); const withFee = base - a.fee; return withFee < FREE_DELIVERY_FROM ? withFee : base }
const up10 = (x: number) => Math.ceil(x / 10) * 10
const advNum = (v: string) => Number(String(v).replace(/[^0-9.]/g, '')) || 0

function PriceAdvisor({ products, ds, api, inp, setMsg }: { products: P[]; ds: Record<string, P>; api: (path: string, body?: unknown) => Promise<any>; inp: string; setMsg: (m: string) => void }) {
  const [name, setName] = useState('')
  const [pid, setPid] = useState('')
  const [busy, setBusy] = useState(false)
  const [mk, setMk] = useState('')
  const [f, setF] = useState({ qty: '', unit: '', inbound: '', damaged: '0', other: '', courier: '250', fee: '250', ret: '15', retCourier: '', ads: '', pack: '30', target: '300', current: '' })
  useEffect(() => { try { const v = localStorage.getItem('mtt-advisor'); if (v) setF((x) => ({ ...x, ...JSON.parse(v) })) } catch { /* no saved values */ } }, [])
  const upd = (k: keyof typeof f, v: string) => setF((x) => { const nx = { ...x, [k]: v }; try { localStorage.setItem('mtt-advisor', JSON.stringify(nx)) } catch { /* ignore */ } return nx })
  const pick = (id: string) => {
    setPid(id); const p = products.find((x) => x.id === id); if (!p) return
    setName(p.name.trim()); upd('current', String(curPrice(p)))
    if (ds[id]?.cost) upd('unit', String(ds[id].cost))
  }
  const fromPhoto = async (file: File | undefined) => {
    if (!file) return
    setBusy(true); setMsg('Photo se product ka naam dhoond raha hoon…')
    try { const d = await api('/api/describe', { image: await shrink(file), hint: 'product' }); setName(d.name || ''); setMsg(d.name ? '✅ Naam mil gaya: ' + d.name : 'Naam nahi mila, khud likh dein.') } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy(false) }
  }
  const a: Adv = { qty: advNum(f.qty), unit: advNum(f.unit), inbound: advNum(f.inbound), damaged: advNum(f.damaged), other: advNum(f.other), courier: advNum(f.courier), fee: advNum(f.fee), ret: advNum(f.ret), retCourier: advNum(f.retCourier), ads: advNum(f.ads), pack: advNum(f.pack) }
  const ok = a.qty > 0 && a.unit > 0 && a.qty - a.damaged > 0 && a.ret < 90
  const remaining = a.qty - a.damaged
  const L = ok ? advLanded(a) : 0
  const L0 = ok ? (a.qty * a.unit + a.inbound + a.other) / a.qty : 0
  const be = ok ? advPrice(a, 0) : 0
  const tg = ok ? advPrice(a, advNum(f.target)) : 0
  const nums = mk.replace(/(\d),(\d{3})/g, '$1$2').split(/[^0-9.]+/).map(Number).filter((x) => x >= 10).sort((x, y) => x - y)
  const med = nums.length ? (nums.length % 2 ? nums[(nums.length - 1) / 2] : (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2) : 0
  let rec = up10(tg); let verdict = ''
  if (ok && med) {
    if (up10(tg) <= med) verdict = `✅ Aap ka target price market ke andar hai. Zyada munafa chahiye to Rs ${up10(med * 0.97).toLocaleString('en-PK')} tak ja sakte hain, phir bhi market se sasta.`
    else if (be <= med) { rec = up10(med * 0.97); verdict = '⚠️ Target munafa market se mehnga paray ga. Market ke barabar qeemat rakhein, munafa kam hoga. Munafa barhane ke liye combo ya "zyada lo, kam do" mein dalein.' }
    else { rec = up10(be); verdict = `❌ Market ki qeemat Rs ${med.toLocaleString('en-PK')} par is stock par nuqsan hai. Ya to combo mein bechein, ya jaldi nikaal kar paisa wapas lein, ya sirf break-even qeemat par bechein.` }
  }
  const searchQ = encodeURIComponent(name.trim())
  const links: Array<[string, string]> = name.trim() ? [
    ['Daraz', `https://www.daraz.pk/catalog/?q=${searchQ}`],
    ['OLX', `https://www.olx.com.pk/items/q-${encodeURIComponent(name.trim().toLowerCase().replace(/\s+/g, '-'))}`],
    ['Google Shopping', `https://www.google.com/search?tbm=shop&q=${searchQ}+price+in+pakistan`],
    ['Facebook', `https://www.facebook.com/marketplace/search/?query=${searchQ}`],
  ] : []
  const card = 'space-y-3 rounded-2xl border border-black/10 p-4'
  const row = (k: keyof typeof f, label: string, ph = '') => (
    <label className="block text-sm"><span className="mb-1 block font-semibold text-black/70">{label}</span>
      <input className={inp} inputMode="decimal" placeholder={ph} value={f[k]} onChange={(e) => upd(k, e.target.value)} /></label>
  )
  const R = (n: number) => 'Rs ' + Math.round(n).toLocaleString('en-PK')
  const at = (price: number) => ({ perOrder: advProfit(a, price), total: advProfit(a, price) * remaining })
  const recP = ok ? at(rec) : null
  return (
    <section className="space-y-4">
      <div className={card}>
        <h2 className="font-bold">1) Product</h2>
        <select className={inp} value={pid} onChange={(e) => pick(e.target.value)}>
          <option value="">— apna product chunein (optional) —</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name.trim()}</option>)}
        </select>
        <input className={inp} placeholder="Ya product ka naam likhein" value={name} onChange={(e) => setName(e.target.value)} />
        <label className="block text-sm font-semibold text-black/70">Ya photo se naam pata karwayen
          <input type="file" accept="image/*" className="mt-1 block" disabled={busy} onChange={(e) => { fromPhoto(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {links.length > 0 && (
          <div>
            <p className="mb-1 text-sm font-semibold text-black/70">Market ka bhao dekhein (naye tab mein khulta hai):</p>
            <div className="flex flex-wrap gap-2">{links.map(([t, u]) => <a key={t} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full bg-sky-100 px-4 py-2 text-sm font-semibold text-sky-800">{t}</a>)}</div>
          </div>
        )}
        <label className="block text-sm"><span className="mb-1 block font-semibold text-black/70">Dusron ki qeematein (3-5, space ya nayi line se alag karein)</span>
          <textarea className={inp} rows={2} placeholder="1200 1450 1350 990" value={mk} onChange={(e) => setMk(e.target.value)} /></label>
        {nums.length > 0 && <p className="text-sm">Market: sab se kam <b>{R(nums[0])}</b> · beech wali <b>{R(med)}</b> · sab se zyada <b>{R(nums[nums.length - 1])}</b> ({nums.length} qeematein)</p>}
      </div>

      <div className={card}>
        <h2 className="font-bold">2) Aap ka kharcha (is stock ka)</h2>
        <div className="grid grid-cols-2 gap-3">
          {row('qty', 'Kitne piece khareede', '10')}
          {row('unit', 'Ek piece ki qeemat (Rs)', '800')}
          {row('inbound', 'Mangwane ki shipping (kul Rs)', '1500')}
          {row('damaged', 'Kitne piece kharab/gum', '1')}
          {row('other', 'Aur kharcha (kul Rs, optional)')}
          {row('pack', 'Packing per parcel (Rs)', '30')}
        </div>
      </div>

      <div className={card}>
        <h2 className="font-bold">3) Bechte waqt ka kharcha</h2>
        <div className="grid grid-cols-2 gap-3">
          {row('courier', 'Courier kharcha per parcel (Rs)', '250')}
          {row('fee', 'Customer se delivery charge (Rs)', '250')}
          {row('ret', 'COD wapsi (%)', '15')}
          {row('retCourier', 'Wapsi ka courier (khali = barabar)')}
          {row('ads', 'Ad kharcha per order (Rs)', '0')}
          {row('target', 'Munafa chahiye per order (Rs)', '300')}
        </div>
        <p className="text-xs text-black/50">Delivery charge Rs 5,000 se upar ke order par customer se nahi liya jata (site ka rule). COD wapsi: har 100 mein se kitne parcel wapas aate hain.</p>
      </div>

      <div className={card}>
        <h2 className="font-bold">Nateeja</h2>
        {!ok ? <p className="text-sm text-black/60">Kitne piece, ek piece ki qeemat aur kharab piece bharein, phir nateeja yahan aayega.</p> : (<>
          <div className="space-y-1 text-sm">
            <p>Bechne layak piece: <b>{remaining}</b> (kharab: {a.damaged})</p>
            <p>Ek piece ki asal lagat (shipping + kharab shamil): <b>{R(L)}</b></p>
            {L > L0 + 0.5 && <p className="text-amber-700">Shipping aur kharab piece ki wajah se har piece par <b>{R(L - L0)}</b> zyada kharcha hai.</p>}
            <p>Break-even qeemat (na nafa, na nuqsan): <b>{R(up10(be))}</b></p>
            <p>Aap ke target ({R(advNum(f.target))} munafa) ki qeemat: <b>{R(up10(tg))}</b></p>
          </div>
          <div className="rounded-xl bg-green-50 p-3">
            <p className="text-sm font-semibold text-green-900">Tajweez karda qeemat</p>
            <p className="text-3xl font-extrabold text-green-700">{R(rec)}</p>
            {recP && <p className="mt-1 text-sm text-green-900">Munafa per delivered order: <b>{R(recP.perOrder)}</b> · baqi {remaining} piece bikne par kul munafa: <b>{R(recP.total)}</b></p>}
          </div>
          {verdict && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{verdict}</p>}
          {!med && <p className="text-xs text-black/50">Upar dusron ki qeematein likhein to main bata doon ga ke aap ki qeemat market ke andar hai ya nahi.</p>}
          {advNum(f.current) > 0 && <p className="text-sm">Abhi site par qeemat {R(advNum(f.current))}: munafa per order <b className={advProfit(a, advNum(f.current)) < 0 ? 'text-red-600' : ''}>{R(advProfit(a, advNum(f.current)))}</b></p>}
          <table className="w-full text-left text-sm">
            <thead><tr className="text-black/50"><th className="py-1">Qeemat</th><th>Munafa/order</th><th>Kul munafa</th></tr></thead>
            <tbody>{[up10(be), rec, up10(rec * 1.1), ...(med ? [up10(med)] : [])].filter((v, i, arr) => arr.indexOf(v) === i).sort((x, y) => x - y).map((v) => { const r = at(v); return (
              <tr key={v} className="border-t border-black/10"><td className="py-1 font-semibold">{R(v)}{v === rec ? ' ⭐' : ''}</td><td className={r.perOrder < 0 ? 'text-red-600' : ''}>{R(r.perOrder)}</td><td className={r.total < 0 ? 'text-red-600' : ''}>{R(r.total)}</td></tr>) })}</tbody>
          </table>
        </>)}
      </div>
    </section>
  )
}

// ---------- Leads: chats (Messenger / Marketplace / WhatsApp) that are not orders yet ----------
const LEAD_LABEL: Record<string, string> = { new: 'Naya', pending: 'Intezar', ordered: 'Order ho gaya', lost: 'Chhor diya' }
const LEAD_COLOR: Record<string, string> = { new: 'bg-sky-100 text-sky-800', pending: 'bg-amber-100 text-amber-800', ordered: 'bg-green-100 text-green-800', lost: 'bg-black/10 text-black/60' }
const dayStr = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return d.toLocaleDateString('en-CA') }
const agoText = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 60 ? `${m} min pehle` : m < 1440 ? `${Math.round(m / 60)} ghante pehle` : `${Math.round(m / 1440)} din pehle` }
const waNumber = (ph: string) => { const d = String(ph).replace(/\D/g, ''); return d.startsWith('92') ? d : d.startsWith('0') ? '92' + d.slice(1) : d.length === 10 ? '92' + d : d }
const LEAD_TEMPLATES: Array<[string, string]> = [
  ['Available hai', 'Ji, available hai ✅ Qeemat Rs ___. Cash on Delivery, poore Pakistan mein (2-5 working days), 7-Day Easy Return. Jo dikhaya wohi milay ga.'],
  ['Order ka tareeqa', 'Order ke liye ye ek saath bhej dein:\n1) Naam\n2) Phone number\n3) Mukammal address\n4) City\n5) Kitne piece\nHum usi waqt confirm kar dein ge 😊'],
  ['Order confirm', 'Shukriya! Aap ka order confirm ho gaya ✅ Parcel 2-5 working days mein pohanch jaye ga. Dispatch par tracking ID bhej dein ge.'],
  ['Follow-up', 'Assalam o Alaikum! Kya aap ne order ka faisla kiya? Aaj order karein to kal dispatch kar dein ge. Cash on Delivery hai, koi advance nahi.'],
]
function LeadsTab({ api, inp, btn, setMsg }: { api: (path: string, body?: unknown) => Promise<any>; inp: string; btn: string; setMsg: (m: string) => void }) {
  const [leads, setLeads] = useState<P[] | null>(null)
  const [filter, setFilter] = useState<'open' | 'due' | 'ordered' | 'lost' | 'all'>('open')
  const [nf, setNf] = useState({ name: '', phone: '', product: '', source: 'Marketplace', note: '' })
  const [busy, setBusy] = useState(false)
  const [ord, setOrd] = useState<P | null>(null)
  const [doneOrd, setDoneOrd] = useState<P | null>(null)
  const [of, setOf] = useState<{ address: string; city: string; delivery: string; items: Array<{ name: string; qty: string; price: string }> }>({ address: '', city: '', delivery: '', items: [{ name: '', qty: '1', price: '' }] })
  const n = (v: string) => Number(String(v).replace(/[^0-9.]/g, '')) || 0
  const load = async () => { try { setLeads(await api('/api/leads')) } catch (e: any) { setMsg('❌ ' + e.message) } }
  useEffect(() => { load() }, [])
  const save = async (l: P, patch: P, done?: string) => {
    try { await api('/api/leads', { id: l.id, name: l.name, phone: l.phone, product: l.product, source: l.source, status: l.status, note: l.note, followUp: l.follow_up, ...patch }); await load(); if (done) setMsg(done) } catch (e: any) { setMsg('❌ ' + e.message) }
  }
  const add = async () => {
    if (!nf.name.trim()) return setMsg('❌ Customer ka naam likhein.')
    setBusy(true)
    try { await api('/api/leads', { ...nf, status: 'new', followUp: '' }); setNf({ ...nf, name: '', phone: '', product: '', note: '' }); await load(); setMsg('✅ Lead save ho gayi.') } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy(false) }
  }
  const edit = (l: P) => {
    const name = prompt('Naam', l.name); if (name === null) return
    const phone = prompt('Phone (0300 1234567)', l.phone || ''); if (phone === null) return
    const product = prompt('Product / kya chahiye', l.product || ''); if (product === null) return
    save(l, { name, phone, product })
  }
  const openOrder = (l: P) => { setOrd(l); setOf({ address: '', city: '', delivery: '', items: [{ name: l.product || '', qty: '1', price: '' }] }) }
  const sub = of.items.reduce((t, i) => t + Math.max(1, n(i.qty)) * n(i.price), 0)
  const delivery = of.delivery.trim() === '' ? (sub >= 5000 ? 0 : 250) : n(of.delivery)
  const makeOrder = async () => {
    if (!ord) return; setBusy(true)
    try {
      const r = await api('/api/leads/order', { id: ord.id, address: of.address, city: of.city, delivery, items: of.items.filter((i) => i.name.trim() || n(i.price)).map((i) => ({ name: i.name, qty: Math.max(1, n(i.qty)), unitPrice: n(i.price) })) })
      setMsg(`✅ Order ban gaya: ${r.orderId} (kul Rs ${Number(r.total).toLocaleString('en-PK')}).`); setDoneOrd({ id: r.orderId, status: 'confirmed', name: ord.name, phone: ord.phone, city: of.city, address: of.address.trim(), items: r.items, subtotal: r.subtotal, delivery: r.delivery, total: r.total, notes: `[${ord.source || 'Chat'}]` }); setOrd(null); await load()
    } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy(false) }
  }
  const today = dayStr()
  const open = (l: P) => l.status === 'new' || l.status === 'pending'
  const due = (l: P) => open(l) && !!l.follow_up && l.follow_up <= today
  const all = leads || []
  const count = { open: all.filter(open).length, due: all.filter(due).length, ordered: all.filter((l) => l.status === 'ordered').length, lost: all.filter((l) => l.status === 'lost').length }
  const rank = (l: P) => (due(l) ? 0 : l.status === 'pending' ? 1 : l.status === 'new' ? 2 : l.status === 'ordered' ? 3 : 4)
  const list = all.filter((l) => (filter === 'all' ? true : filter === 'open' ? open(l) : filter === 'due' ? due(l) : l.status === filter)).sort((a, b) => rank(a) - rank(b) || String(b.updated_at).localeCompare(String(a.updated_at)))
  const chip = (k: typeof filter, label: string, c?: number) => <button key={k} type="button" onClick={() => setFilter(k)} className={'rounded-full px-3 py-1.5 text-sm font-semibold ' + (filter === k ? 'bg-brand-500 text-white' : 'bg-black/5 text-black/70')}>{label}{c !== undefined ? ` (${c})` : ''}</button>
  const card = 'space-y-3 rounded-2xl border border-black/10 p-4'
  return (
    <section className="space-y-4">
      <div className={card}>
        <h2 className="font-bold">Nayi chat / lead likhein (10 second)</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className={inp} placeholder="Customer ka naam" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} />
          <input className={inp} inputMode="tel" placeholder="Phone (agar mila)" value={nf.phone} onChange={(e) => setNf({ ...nf, phone: e.target.value })} />
        </div>
        <input className={inp} placeholder="Kya chahiye (jaise QT500 earphones)" value={nf.product} onChange={(e) => setNf({ ...nf, product: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <select className={inp} value={nf.source} onChange={(e) => setNf({ ...nf, source: e.target.value })}>{['Marketplace', 'Messenger', 'WhatsApp', 'Instagram', 'Website', 'Dusra'].map((x) => <option key={x}>{x}</option>)}</select>
          <input className={inp} placeholder="Note (optional)" value={nf.note} onChange={(e) => setNf({ ...nf, note: e.target.value })} />
        </div>
        <button className={btn + ' w-full'} disabled={busy} onClick={add}>Lead save karein</button>
      </div>

      <div className="flex flex-wrap gap-2">
        {chip('open', 'Khule', count.open)}{chip('due', '⏰ Aaj follow-up', count.due)}{chip('ordered', 'Order ho gaye', count.ordered)}{chip('lost', 'Chhore', count.lost)}{chip('all', 'Sab')}
      </div>

      {leads === null ? <p className="text-sm text-black/50">Load ho raha hai…</p> : list.length === 0 ? <p className="text-sm text-black/50">Is filter mein koi lead nahi.</p> : list.map((l) => (
        <div key={l.id} className={card + (due(l) ? ' border-red-300 bg-red-50/40' : '')}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-bold">{l.name}{l.phone ? <span className="font-normal text-black/50"> · {l.phone}</span> : null}</p>
              <p className="text-sm text-black/70">{l.product || 'Product nahi likha'} <span className="text-black/40">· {l.source}</span></p>
            </div>
            <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ' + (LEAD_COLOR[l.status] || '')}>{LEAD_LABEL[l.status] || l.status}</span>
          </div>
          {l.note && <p className="rounded-lg bg-black/5 px-3 py-2 text-sm">{l.note}</p>}
          <p className="text-xs text-black/50">Aakhri update {agoText(l.updated_at)}{l.follow_up ? ` · follow-up: ${l.follow_up === today ? 'AAJ' : l.follow_up}` : ''}{l.order_id ? ` · Order ${l.order_id}` : ''}</p>
          <div className="flex flex-wrap gap-1.5">
            {(['new', 'pending', 'ordered', 'lost'] as const).map((st) => <button key={st} type="button" disabled={l.status === st} onClick={() => save(l, { status: st })} className={'rounded-full px-3 py-1 text-xs font-semibold ' + (l.status === st ? LEAD_COLOR[st] : 'border border-black/15 text-black/60')}>{LEAD_LABEL[st]}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
            <span className="text-black/50">Follow-up:</span>
            <button className="text-brand-600" onClick={() => save(l, { followUp: dayStr(0) }, '✅ Aaj ka follow-up laga diya')}>Aaj</button>
            <button className="text-brand-600" onClick={() => save(l, { followUp: dayStr(1) }, '✅ Kal ka follow-up laga diya')}>Kal</button>
            <button className="text-brand-600" onClick={() => save(l, { followUp: dayStr(3) }, '✅ 3 din baad ka follow-up laga diya')}>3 din</button>
            {l.follow_up && <button className="text-black/50" onClick={() => save(l, { followUp: '' })}>Hatayen</button>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
            {l.phone && <a className="text-[#128c4a]" href={`https://wa.me/${waNumber(l.phone)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            {l.status !== 'ordered' && <button className="text-purple-700" onClick={() => openOrder(l)}>✅ Order bana do</button>}
            <button className="text-black/60" onClick={() => { const nt = prompt('Note', l.note || ''); if (nt !== null) save(l, { note: nt }) }}>Note</button>
            <button className="text-black/60" onClick={() => edit(l)}>Edit</button>
            <button className="text-red-600" onClick={() => { if (confirm(`${l.name} ki lead delete karein?`)) api('/api/leads/delete', { id: l.id }).then(load).catch((e: Error) => setMsg('❌ ' + e.message)) }}>Delete</button>
          </div>
        </div>
      ))}

      <details className={card}>
        <summary className="cursor-pointer font-bold">Tayyar jawab (tap karke copy)</summary>
        <div className="mt-3 space-y-2">
          {LEAD_TEMPLATES.map(([t, txt]) => <button key={t} type="button" className="block w-full rounded-xl border border-black/10 p-3 text-left text-sm" onClick={async () => { try { await navigator.clipboard.writeText(txt); setMsg(`✅ "${t}" copy ho gaya`) } catch { setMsg(txt) } }}><b>{t}</b><br /><span className="whitespace-pre-line text-black/60">{txt}</span></button>)}
        </div>
      </details>

      {doneOrd && <ConfirmCard order={doneOrd} api={api} setMsg={setMsg} onClose={() => setDoneOrd(null)} />}
      {ord && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-3 sm:items-center">
          <div className="max-h-[94vh] w-full max-w-md space-y-3 overflow-auto rounded-3xl bg-white p-4">
            <div className="flex items-center justify-between"><h3 className="font-bold">Order: {ord.name}</h3><button className="text-3xl leading-none text-black/50" onClick={() => setOrd(null)} aria-label="Band karein">×</button></div>
            {!/^3\d{9}$/.test(String(ord.phone || '').replace(/\D/g, '').slice(-10)) && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Is lead mein sahi mobile number nahi hai. Pehle "Edit" se number likh dein (jaise 0300 1234567).</p>}
            <textarea className={inp} rows={3} placeholder="Mukammal address" value={of.address} onChange={(e) => setOf({ ...of, address: e.target.value })} />
            <input className={inp} placeholder="City" value={of.city} onChange={(e) => setOf({ ...of, city: e.target.value })} />
            {of.items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_60px_90px] gap-2">
                <input className={inp} placeholder="Item ka naam" value={it.name} onChange={(e) => setOf({ ...of, items: of.items.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                <input className={inp} inputMode="numeric" placeholder="Qty" value={it.qty} onChange={(e) => setOf({ ...of, items: of.items.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)) })} />
                <input className={inp} inputMode="numeric" placeholder="Rs ek ki" value={it.price} onChange={(e) => setOf({ ...of, items: of.items.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)) })} />
              </div>
            ))}
            {of.items.length < 5 && <button type="button" className="text-sm font-semibold text-brand-600" onClick={() => setOf({ ...of, items: [...of.items, { name: '', qty: '1', price: '' }] })}>+ Aur item</button>}
            <input className={inp} inputMode="numeric" placeholder={`Delivery charge (khali = khud: ${sub >= 5000 ? 'Rs 0' : 'Rs 250'})`} value={of.delivery} onChange={(e) => setOf({ ...of, delivery: e.target.value })} />
            <p className="text-sm">Items Rs {sub.toLocaleString('en-PK')} + delivery Rs {delivery} = <b>Rs {(sub + delivery).toLocaleString('en-PK')}</b> (Cash on Delivery)</p>
            <div className="grid grid-cols-2 gap-2">
              <button className="rounded-full bg-black/5 px-4 py-3 font-semibold" disabled={busy} onClick={() => setOrd(null)}>Cancel</button>
              <button className={btn} disabled={busy} onClick={makeOrder}>Order banayen</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/** Facts the product chat bot may use. The owner can paste supplier text and let AI turn it into a clean fact sheet + FAQ (only from that text). */
function BotInfoField({ value, setValue, name, api, setMsg, inp }: { value: string; setValue: (v: string) => void; name: string; api: (path: string, body?: unknown) => Promise<any>; setMsg: (m: string) => void; inp: string }) {
  const [paste, setPaste] = useState('')
  const [busy, setBusy] = useState(false)
  const make = async () => {
    setBusy(true); setMsg('AI facts nikaal raha hai (10-30 second)…')
    try { const d = await api('/api/botinfo', { name, text: paste }); setValue((value.trim() ? value.trim() + '\n\n' : '') + d.info); setPaste(''); setMsg('✅ Maloomat tayyar. Check kar lein, ghalat line hata dein.') } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy(false) }
  }
  return (
    <div className="space-y-2 rounded-xl border border-purple-200 bg-purple-50/40 p-3">
      <div className="text-sm font-semibold">🤖 Chat bot ke liye product ki maloomat</div>
      <p className="text-xs text-black/60">Bot customer ko isi se jawab deta hai (battery, box mein kya, colour, warranty, compatibility). Sirf wohi likhein jo sach ho. Jo yahan nahi hoga, bot "pata nahi" kahe ga aur sawal Chats tab mein nazar aaye ga.</p>
      <textarea className={inp} rows={7} placeholder={'Battery: …\nPlaytime: …\nCharging: …\nColours: …\nBox mein: …\nWarranty: …\nCompatibility: …\n\nFAQ:\nQ: … A: …'} value={value} maxLength={4000} onChange={(e) => setValue(e.target.value)} />
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-purple-700">Supplier/HHC ka text paste karein, AI facts bana de</summary>
        <div className="mt-2 space-y-2">
          <textarea className={inp} rows={5} placeholder="Supplier ke product page ya box ka text yahan paste karein (kam az kam 2-3 lines)" value={paste} maxLength={6000} onChange={(e) => setPaste(e.target.value)} />
          <button type="button" className="w-full rounded-full bg-purple-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50" disabled={busy || paste.trim().length < 40} onClick={make}>✨ Is se facts aur FAQ banayen</button>
          <p className="text-xs text-black/50">AI sirf aap ke paste kiye hue text se likhta hai, apni taraf se kuch nahi jorta.</p>
        </div>
      </details>
    </div>
  )
}

// ---------- Business Coach: where is the problem and what to do this week (from the shop's real numbers) ----------
const COACH_LEVEL: Record<string, string> = { red: 'border-red-400 bg-red-50', amber: 'border-amber-400 bg-amber-50', green: 'border-green-500 bg-green-50' }
const COACH_ICON: Record<string, string> = { red: '🔴', amber: '🟠', green: '🟢' }
function CoachTab({ api, products, edit, setMsg, inp, btn }: { api: (path: string, body?: unknown) => Promise<any>; products: P[]; edit: (p: P) => void; setMsg: (m: string) => void; inp: string; btn: string }) {
  const [r, setR] = useState<P | null>(null)
  const [q, setQ] = useState('')
  const [ans, setAns] = useState('')
  const [busy, setBusy] = useState(false)
  const load = async () => { setR(null); try { setR(await api('/api/coach')) } catch (e: any) { setMsg('❌ ' + e.message) } }
  useEffect(() => { load() }, [])
  const ask = async (text?: string) => {
    const question = (text ?? q).trim(); if (question.length < 3) return setMsg('❌ Sawal likhein.')
    setQ(question); setBusy(true); setAns('')
    try { setAns((await api('/api/coach-chat', { question })).answer) } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy(false) }
  }
  const open = (id: string) => { const p = products.find((x) => x.id === id); if (p) edit(p) }
  const card = 'space-y-2 rounded-2xl border border-black/10 p-4'
  const n = r?.numbers
  const stat = (label: string, value: string, sub?: string) => (
    <div className="rounded-xl bg-black/5 p-3"><div className="text-xs text-black/50">{label}</div><div className="text-lg font-extrabold">{value}</div>{sub && <div className="text-xs text-black/50">{sub}</div>}</div>
  )
  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-purple-50 p-4 text-sm text-purple-900">🩺 <b>Business Coach</b> aap ki site ke asli numbers (visitors, orders, stock, chats) dekh kar batata hai ke masla kahan hai aur is hafte kya karna hai. Pehle 1-2 mahine sale na hona naye store ke liye aam hai, aur is ka hal chhote, tay shuda qadam hain.</div>
      {!r ? <p className="text-sm text-black/50">Hisaab ho raha hai…</p> : (<>
        {r.todo.length > 0 && (
          <div className={card + ' border-brand-500 bg-orange-50'}>
            <h2 className="font-bold">✅ Aaj ke 3 kaam</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm">{r.todo.map((t: string, i: number) => <li key={i}>{t}</li>)}</ol>
          </div>
        )}
        <div className={card}>
          <div className="flex items-center justify-between"><h2 className="font-bold">📊 Aap ke numbers</h2><button className="text-sm font-semibold text-brand-600" onClick={load}>🔄 Naya hisaab</button></div>
          <div className="grid grid-cols-2 gap-2">
            {stat('Page views (7 din)', String(n.pv7), `pichle 7: ${n.prev7} · roz ~${n.perDay}`)}
            {stat('Product views (30 din)', String(n.productViews30))}
            {stat('Orders (30 din)', String(n.orders30), `Rs ${Number(n.rev30).toLocaleString('en-PK')}`)}
            {stat('Order tanasub', n.conv + '%', 'order / product views')}
            {stat('Stock', `${n.stockUnits} piece`, `Rs ${Number(n.stockValue).toLocaleString('en-PK')} (bechne ki qeemat)`)}
            {stat('Na bikne wala', `${n.deadUnits} piece`, `${n.deadCount} products, 3+ hafte se`)}
            {stat('Khuli chats (Leads)', String(n.leads.open), `${n.leads.due} ka follow-up baqi`)}
            {stat('Bot ke na-jawab sawal', String(n.chat.u), `${n.chat.n} chats (30 din)`)}
          </div>
          {n.refs.length > 0 && <p className="text-xs text-black/60">Visitors kahan se aaye (30 din): {n.refs.map((x: P) => `${x.name} ${x.n}`).join(' · ')}</p>}
        </div>

        <div className="space-y-2">
          <h2 className="font-bold">🩺 Tashkhees</h2>
          {r.problems.map((x: P, i: number) => (
            <div key={i} className={'space-y-1 rounded-2xl border-l-4 p-3 text-sm ' + (COACH_LEVEL[x.level] || '')}>
              <p className="font-bold">{COACH_ICON[x.level]} {x.title}</p>
              <p className="text-black/70">{x.why}</p>
              {x.actions.length > 0 && <ul className="list-disc space-y-0.5 pl-5">{x.actions.map((a: string, j: number) => <li key={j}>{a}</li>)}</ul>}
            </div>
          ))}
        </div>

        {r.focus.length > 0 && (
          <div className={card}>
            <h2 className="font-bold">🎯 Sirf in 3-5 products par focus karein</h2>
            <p className="text-xs text-black/60">Inhi ki video, poster, Marketplace listing aur status banayen. Baqi ko abhi chhor dein.</p>
            {r.focus.map((f: P) => (
              <div key={f.id} className="flex items-center justify-between gap-2 border-t border-black/10 pt-2 text-sm">
                <div className="min-w-0"><div className="truncate font-semibold">{f.name}</div><div className="text-xs text-black/50">stock {f.stock} · Rs {Number(f.price).toLocaleString('en-PK')} · {f.why}</div></div>
                <button className="shrink-0 font-semibold text-brand-600" onClick={() => open(f.id)}>Edit</button>
              </div>
            ))}
          </div>
        )}

        {r.clearance.length > 0 && (
          <div className={card}>
            <h2 className="font-bold">🧹 Stock nikalne ka plan (na bikne wale)</h2>
            <p className="text-xs text-black/60">Hafte 1 mein pehli qeemat, hafte 2 mein doosri. Edit mein "Sale price" mein likh dein. Cost ka pata ho to usse neeche na jayen, warna aakhri 2 haftay mein loss limit tay kar ke bechein.</p>
            {r.clearance.map((c: P) => (
              <div key={c.id} className="flex items-center justify-between gap-2 border-t border-black/10 pt-2 text-sm">
                <div className="min-w-0"><div className="truncate font-semibold">{c.name}</div><div className="text-xs text-black/50">stock {c.stock} · abhi Rs {Number(c.price).toLocaleString('en-PK')} → <b>hafta 1: Rs {Number(c.w1).toLocaleString('en-PK')}</b> → hafta 2: Rs {Number(c.w2).toLocaleString('en-PK')}{c.cost ? ` · cost Rs ${c.cost}` : ''}</div></div>
                <button className="shrink-0 font-semibold text-brand-600" onClick={() => open(c.id)}>Edit</button>
              </div>
            ))}
          </div>
        )}

        <div className={card}>
          <h2 className="font-bold">📅 Roz ka routine (kul 60-90 minute)</h2>
          <ul className="list-disc space-y-0.5 pl-5 text-sm">
            <li><b>Break mein 15 min:</b> orders aur chats ke jawab, 1 status.</li>
            <li><b>Shaam 30 min:</b> 1 Marketplace listing ya group post, 1 follow-up round (Leads tab).</li>
            <li><b>Shaam 20-30 min:</b> 1 video/reel ya poster banayen (sirf focus products ke).</li>
            <li><b>Itwar 2 ghante:</b> poore hafte ka content, stock nikalne ki qeematein, Coach ka naya hisaab.</li>
          </ul>
          <p className="rounded-xl bg-amber-50 p-3 text-sm"><b>Nuqsan ki hadd:</b> abhi tay kar lein ke is purane stock par zyada se zyada kitna nuqsan bardasht karenge (jaise 20%). 4 hafte baad jo bacha, wo cost ya us se kam par nikal kar paisa wapas karein, aur phir sirf data dekh kar naya maal khareedein.</p>
        </div>

        <div className={card}>
          <h2 className="font-bold">💬 Coach se poochein</h2>
          <div className="flex flex-wrap gap-2">
            {['Kis product par focus karun?', 'Purana stock kaise nikaalun?', 'Sale kyun nahi ho rahi?', 'Is hafte ka plan banayen'].map((t) => <button key={t} type="button" className="rounded-full bg-black/5 px-3 py-1.5 text-sm font-semibold" disabled={busy} onClick={() => ask(t)}>{t}</button>)}
          </div>
          <textarea className={inp} rows={3} placeholder="Apna sawal likhein (jaise: mere paas 20 neckband hain, kya karun?)" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className={btn + ' w-full'} disabled={busy} onClick={() => ask()}>{busy ? 'Coach soch raha hai…' : 'Coach se poochein'}</button>
          {ans && <div className="whitespace-pre-line rounded-xl bg-purple-50 p-3 text-sm">{ans}</div>}
          <p className="text-xs text-black/50">Coach AI hai. Wo aap ke asli numbers dekhta hai, lekin kaam ki guarantee nahi de sakta. Faisla aap ka hai.</p>
        </div>
      </>)}
    </section>
  )
}

// ---------- Offline orders: address check + full WhatsApp confirmation ----------
const prettyPhone = (ph: string) => { const d = String(ph).replace(/\D/g, '').slice(-10); return d.length === 10 ? '0' + d.slice(0, 3) + ' ' + d.slice(3) : ph }
/** Full, polite confirmation for the customer: order, items, address, payment, delivery and return promise, website and tracking link. */
function orderConfirmText(o: P): string {
  const items: P[] = o.items || []
  const lines = items.map((i) => `• ${i.name} × ${i.qty} = ${money(i.unitPrice * i.qty)}`).join('\n')
  const notes = String(o.notes || '')
  const adv = notes.match(/Advance Rs (\d+) mila, parcel par COD Rs (\d+)/)
  const pay = /Poori payment mil chuki/.test(notes) ? '💳 Payment: poori payment mil chuki hai ✅' : adv ? `💳 Payment: Advance ${money(Number(adv[1]))} mil gaya ✅, baqi ${money(Number(adv[2]))} parcel milne par (Cash on Delivery)` : `💳 Payment: Cash on Delivery, ${money(o.total)} parcel milne par`
  return [
    `Assalam o Alaikum ${o.name}! 😊`,
    'Aap ka order Mughal Treasure Tech mein darj kar liya gaya hai.', '',
    `🧾 Order number: ${o.id}`, '📦 Saman:', lines,
    `Items ${money(o.subtotal ?? o.total - (o.delivery || 0))} + delivery ${money(o.delivery || 0)} = Kul ${money(o.total)}`, pay, '',
    '📍 Delivery address:', `${o.address}${o.city ? ', ' + o.city : ''}`, `📞 ${prettyPhone(o.phone)}`, '',
    '👉 Barae meharbani address check karein. Agar sab theek hai to sirf "CONFIRM" likh dein, warna sahi address bhej dein.', '',
    '🚚 Delivery: 2-5 working days', '🔁 7-Day Easy Return • Jo dikhaya wohi milay ga', '',
    `🔎 Order track karein: ${location.origin}/track?id=${o.id} (apna mobile number daalein)`,
    `🛒 Hamari website: ${location.origin}`, `📲 Koi sawal ho to WhatsApp: ${SITE.phoneDisplay}`, '', 'Shukriya! Mughal Treasure Tech 🌟',
  ].join('\n')
}
/** How much the courier should collect: the full total, less any advance, or nothing if it is already paid. */
function codOf(o: P): number {
  const notes = String(o.notes || '')
  if (/Poori payment mil chuki/.test(notes)) return 0
  const m = notes.match(/COD Rs (\d+)/)
  return m ? Number(m[1]) : Number(o.total)
}
/** Warm message sent after the customer confirms: thanks, what happens next, tracking, return promise, website. */
function thankYouText(o: P, withTrack = true): string {
  const cod = codOf(o)
  return [
    `Shukriya ${o.name}! 🎉`, `Aap ka order ${o.id} confirm ho gaya hai ✅`, '',
    '📦 Hum aap ka saman achhi tarah pack kar ke jald dispatch karein ge. Dispatch hote hi tracking number aap ko yahin bhej dein ge.',
    cod > 0 ? `🚚 Delivery 2-5 working days mein hogi. Parcel milne par ${money(cod)} dene honge (Cash on Delivery).` : '🚚 Delivery 2-5 working days mein hogi. Aap ki payment mukammal hai, parcel par kuch dena nahi.',
    '🔁 Parcel kholte hi dekh lein: jo dikhaya wohi milay ga. Koi masla ho to 7 din ke andar track page par "Return / Complaint" dabayen ya yahin WhatsApp par bata dein, hum madad karein ge.',
    ...(withTrack ? ['', `🔎 Order track karein: ${location.origin}/track?id=${o.id}`] : []), '',
    `🛒 Dobara khareedari ke liye: ${location.origin}`, `📲 Koi bhi sawal: WhatsApp ${SITE.phoneDisplay}`, '',
    'Hamare saath khareedari karne ka bohat shukriya! 🌟', 'Mughal Treasure Tech',
  ].join('\n')
}
const waLinkFor = (ph: string, text: string) => 'https://wa.me/' + waNumber(ph) + '?text=' + encodeURIComponent(text)

function ConfirmCard({ order, api, setMsg, onClose, onStatus }: { order: P; api: (path: string, body?: unknown) => Promise<any>; setMsg: (m: string) => void; onClose: () => void; onStatus?: () => void }) {
  const [stage, setStage] = useState<'confirm' | 'thanks'>('confirm')
  const [confirmText, setConfirmText] = useState(orderConfirmText(order))
  const [thanksText, setThanksText] = useState(thankYouText(order))
  const [confirmed, setConfirmed] = useState(order.status === 'confirmed')
  const text = stage === 'confirm' ? confirmText : thanksText
  const setText = stage === 'confirm' ? setConfirmText : setThanksText
  const copy = async () => { try { await navigator.clipboard.writeText(text); setMsg('✅ Message copy ho gaya') } catch { setMsg(text) } }
  const markConfirmed = async () => { try { await api('/api/order-status', { id: order.id, status: 'confirmed' }); setConfirmed(true); setStage('thanks'); setMsg('✅ Order "confirmed" ho gaya'); onStatus?.() } catch (e: any) { setMsg('❌ ' + e.message) } }
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-3 sm:items-center">
      <div className="max-h-[94vh] w-full max-w-md space-y-3 overflow-auto rounded-3xl bg-white p-4">
        <div className="flex items-center justify-between"><h3 className="font-bold">{stage === 'confirm' ? `✅ Order ${order.id} ban gaya` : `🎉 Order ${order.id} confirm`}</h3><button className="text-3xl leading-none text-black/50" onClick={onClose} aria-label="Band karein">×</button></div>
        <div className="grid grid-cols-2 gap-1 text-center text-xs font-semibold">
          <span className={'rounded-full px-2 py-1 ' + (stage === 'confirm' ? 'bg-brand-500 text-white' : 'bg-black/5 text-black/50')}>1) Confirmation bhejein</span>
          <span className={'rounded-full px-2 py-1 ' + (stage === 'thanks' ? 'bg-brand-500 text-white' : 'bg-black/5 text-black/50')}>2) Shukriya bhejein</span>
        </div>
        <p className="text-sm text-black/70">{stage === 'confirm' ? 'Ye mukammal confirmation customer ko WhatsApp par bhejein (saman, address, qeemat, delivery, tracking, website). Chahein to message badal sakte hain.' : 'Customer ne confirm kar diya. Ab ye shukriya wala message bhejein (aage kya hoga, delivery, return, website).'}</p>
        <textarea className="w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm" rows={stage === 'confirm' ? 14 : 12} value={text} onChange={(e) => setText(e.target.value)} />
        <a className="block rounded-full bg-[#25D366] px-4 py-3 text-center font-semibold text-white" target="_blank" rel="noreferrer" href={waLinkFor(order.phone, text)}>{stage === 'confirm' ? '📲 WhatsApp par confirmation bhejein' : '🎉 WhatsApp par shukriya bhejein'}</a>
        <button className="w-full rounded-full bg-black/5 px-4 py-2.5 font-semibold" onClick={copy}>Message copy karein</button>
        {stage === 'confirm' && !confirmed && <button className="w-full rounded-full bg-brand-500 px-4 py-3 font-semibold text-white" onClick={markConfirmed}>Customer ne CONFIRM likh diya ✅ (phir shukriya message)</button>}
        {stage === 'confirm' && confirmed && <button className="w-full rounded-full bg-brand-500 px-4 py-3 font-semibold text-white" onClick={() => setStage('thanks')}>🎉 Ab shukriya wala message dekhein</button>}
        {stage === 'thanks' && <button className="w-full rounded-full bg-black/5 px-4 py-2.5 font-semibold" onClick={() => setStage('confirm')}>← Confirmation wala message</button>}
        <button className="w-full rounded-full bg-black/5 px-4 py-2.5 font-semibold" onClick={onClose}>Band karein</button>
      </div>
    </div>
  )
}

function AddressBox({ order, api, inp, setMsg, onSaved }: { order: P; api: (path: string, body?: unknown) => Promise<any>; inp: string; setMsg: (m: string) => void; onSaved: () => void }) {
  const [edit, setEdit] = useState<{ name: string; phone: string; city: string; address: string } | null>(null)
  const missing = checkAddress(order.address || '', order.city || '', order.phone || '').filter((c) => c.required && !c.ok)
  const open = order.status === 'new' || order.status === 'confirmed'
  const save = async () => {
    try { await api('/api/order-edit', { id: order.id, ...edit }); setEdit(null); setMsg('✅ Address update ho gaya'); onSaved() } catch (e: any) { setMsg('❌ ' + e.message) }
  }
  return (
    <div className="space-y-1.5">
      <div>{order.address}, {order.city}</div>
      {open && missing.length > 0 && <div className="text-xs font-semibold text-red-700">❌ Address check: {missing.map((m) => m.label).join(' • ')}</div>}
      {open && !edit && (
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <a className="rounded-full bg-black/5 px-3 py-1.5" target="_blank" rel="noreferrer" href={mapsLink(order.address || '', order.city || '')}>🗺️ Map</a>
          <button className="rounded-full bg-black/5 px-3 py-1.5" onClick={() => setEdit({ name: order.name, phone: order.phone, city: order.city, address: order.address })}>✏️ Address theek karein</button>
          {missing.length > 0 && <a className="rounded-full border border-[#25D366] px-3 py-1.5 text-[#128c4a]" target="_blank" rel="noreferrer" href={waLinkFor(order.phone, askAddressText(order.name, order.address || '', order.city || '', order.phone))}>Kami WhatsApp par poochein</a>}
        </div>
      )}
      {edit && (
        <div className="space-y-2 rounded-xl border border-black/10 p-2">
          {(['name', 'phone', 'city'] as const).map((k) => <input key={k} className={inp} placeholder={k} value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />)}
          <textarea className={inp} rows={3} value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
          <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
            <button className="rounded-full bg-black/5 py-2" onClick={() => setEdit({ ...edit, address: cleanAddress(edit.address) })}>Saaf karein</button>
            <button className="rounded-full bg-brand-500 py-2 text-white" onClick={save}>Save</button>
            <button className="rounded-full bg-black/5 py-2" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}

function AddressTool({ inp, btn, setMsg }: { inp: string; btn: string; setMsg: (m: string) => void }) {
  const [a, setA] = useState({ name: '', phone: '', city: '', address: '' })
  const address = cleanAddress(a.address)
  const checks = checkAddress(address, a.city, a.phone)
  const ready = checks.every((c) => c.ok || !c.required)
  const text = [a.name && `Naam: ${a.name}`, a.phone && `Phone: ${a.phone}`, `Address: ${address}`, a.city && `City: ${a.city}`].filter(Boolean).join('\n')
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); setMsg('✅ Copy ho gaya') } catch { setMsg(t) } }
  const labels = { name: 'Naam', phone: 'Mobile number (03XXXXXXXXX)', city: 'City / District' }
  return (
    <div className="space-y-3 py-3">
      {(['name', 'phone', 'city'] as const).map((k) => <input key={k} className={inp} placeholder={labels[k]} value={a[k]} onChange={(e) => setA({ ...a, [k]: e.target.value })} />)}
      <textarea className={inp} rows={4} placeholder="Customer ka address paste karein" value={a.address} onChange={(e) => setA({ ...a, address: e.target.value })} />
      {a.address && (
        <>
          <pre className="whitespace-pre-wrap rounded-xl border border-dashed border-black/20 p-3 font-sans text-sm">{text}</pre>
          <div className="text-xs">{checks.map((c) => <p key={c.label} className={c.ok ? 'text-emerald-700' : c.required ? 'text-red-700' : 'text-amber-700'}>{c.ok ? '✅' : '❌'} {c.label}</p>)}</div>
          <p className="text-sm font-semibold">{ready ? 'Likha hua poora lagta hai. Customer se confirm zaroor karein.' : 'Address adhoora hai, customer se poochein.'}</p>
          <button className={btn + ' w-full'} onClick={() => copy(text)}>📋 Address copy</button>
          <button className="w-full rounded-full bg-black/5 px-4 py-2.5 text-sm font-semibold" onClick={() => copy(askAddressText(a.name, address, a.city, a.phone))}>Customer se poochne wala message copy</button>
          <a className="block text-center text-sm font-semibold text-sky-700" target="_blank" rel="noreferrer" href={mapsLink(address, a.city)}>🗺️ Google Maps par dekhein</a>
        </>
      )}
    </div>
  )
}

// Order risk: server flags, address check and scam wording in the note. A hint only, never auto-cancels.
function orderRisk(o: P) {
  const why: string[] = [...(o.flags || [])]
  let score = why.length
  if (checkAddress(o.address || '', o.city || '', o.phone || '').some((c) => c.required && !c.ok)) { score += 1; why.push('Address adhoora') }
  if (/gift ?card|google play|itunes|steam card/i.test(o.notes || '')) { score += 3; why.push('Gift card ki baat') }
  if (/galti se|zyada (paise|payment|bhej)|overpaid/i.test(o.notes || '')) { score += 3; why.push('Extra paise / wapsi wali baat') }
  const label = score >= 3 ? '🔴 Suspicious' : score >= 1 ? '🟡 Check karein' : '🟢 Theek lagta hai'
  return { label, why }
}
const isStale = (o: P) => o.status === 'new' && Date.now() - new Date(o.createdAt || o.created_at).getTime() > 24 * 3600 * 1000

function downloadOrders(orders: P[]) {
  const cell = (v: unknown) => { const t = String(v ?? ''); return '"' + (/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""') + '"' }
  const rows = [['Order', 'Date', 'Status', 'Naam', 'Phone', 'City', 'Address', 'Items', 'Total', 'Tracking', 'Note'],
    ...orders.map((o) => [o.id, o.createdAt || o.created_at, o.status, o.name, o.phone, o.city, o.address, (o.items || []).map((i: P) => `${i.name} x${i.qty}`).join('; '), o.total, o.tracking, o.notes])]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

function OfflineOrder({ api, products, inp, btn, setMsg, onCreated }: { api: (path: string, body?: unknown) => Promise<any>; products: P[]; inp: string; btn: string; setMsg: (m: string) => void; onCreated: () => void }) {
  const blank = { name: '', phone: '', city: 'Lahore', address: '', notes: '', delivery: '', pay: 'cod' as 'cod' | 'advance' | 'paid', advance: '' }
  const [f, setF] = useState(blank)
  const [items, setItems] = useState<Array<{ productId: string; name: string; qty: string; price: string }>>([{ productId: '', name: '', qty: '1', price: '' }])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<P | null>(null)
  const [chat, setChat] = useState('')
  const [reading, setReading] = useState(false)
  const readChat = async () => {
    setReading(true)
    try {
      const r = await api('/api/chat-parse', { text: chat })
      setF({ ...blank, name: r.name, phone: r.phone, city: pakistanCities.includes(r.city) ? r.city : r.city ? 'Dusra' : '', address: cleanAddress(r.address), notes: 'Messenger' })
      setMsg('✅ Chat se bhar diya. Naam, number, address aur saman zaroor check karein.')
    } catch (e: any) { setMsg('❌ ' + e.message) } finally { setReading(false) }
  }
  const copyAsk = async (text: string) => { try { await navigator.clipboard.writeText(text); setMsg('✅ Message copy ho gaya, chat mein paste karein') } catch { setMsg(text) } }
  const n = (v: string) => Number(String(v).replace(/[^0-9.]/g, '')) || 0
  const sub = items.reduce((t, i) => t + Math.max(1, n(i.qty)) * n(i.price), 0)
  const delivery = f.delivery.trim() === '' ? (sub >= 5000 ? 0 : 250) : n(f.delivery)
  const total = sub + delivery
  const checks = checkAddress(f.address, f.city, f.phone)
  const missing = checks.filter((c) => c.required && !c.ok)
  const setItem = (i: number, patch: Partial<(typeof items)[number]>) => setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const pickProduct = (i: number, id: string) => { const p = products.find((x) => x.id === id); setItem(i, p ? { productId: id, name: String(p.name).trim(), price: String(curPrice(p)) } : { productId: '' }) }
  const save = async () => {
    if (!f.name.trim()) return setMsg('❌ Customer ka naam likhein.')
    if (missing.length && !confirm('Address/number mein ye kami hai:\n- ' + missing.map((m) => m.label).join('\n- ') + '\n\nPhir bhi order save karein?')) return
    setBusy(true)
    try {
      const body = { name: f.name, phone: f.phone, city: f.city, address: f.address, notes: f.notes, delivery, paid: f.pay === 'paid', advance: f.pay === 'advance' ? n(f.advance) : 0, items: items.filter((i) => i.name.trim() || n(i.price)).map((i) => ({ productId: i.productId, name: i.name, qty: Math.max(1, n(i.qty)), unitPrice: n(i.price) })) }
      const r = await api('/api/manual-order', body)
      const notes = `[Offline] ${f.notes}${f.pay === 'paid' ? ` | Poori payment mil chuki (Rs ${r.total})` : f.pay === 'advance' && r.advance ? ` | Advance Rs ${r.advance} mila, parcel par COD Rs ${r.total - r.advance}` : ''}`
      setDone({ id: r.orderId, status: 'new', name: f.name.trim(), phone: f.phone, city: f.city, address: f.address.trim(), items: r.items, subtotal: r.subtotal, delivery: r.delivery, total: r.total, notes })
      setMsg('✅ Order save ho gaya (customer ke confirm ka intezar)'); onCreated()
    } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy(false) }
  }
  const card = 'space-y-3 rounded-2xl border border-black/10 p-4'
  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-900">📞 Jis customer se aap ne phone par ya aamne-saamne deal ki, us ka order yahan likhein. Address ki jaanch hogi, order save hoga, aur mukammal confirmation + website ka link customer ke WhatsApp par jayega.</div>
      <div className={card}>
        <h2 className="font-bold">💬 Messenger chat se order</h2>
        <button type="button" className="w-full rounded-full bg-black/5 px-4 py-2.5 text-sm font-semibold" onClick={() => copyAsk('Order ke liye ye ek hi message mein bhej dein:\n1) Naam\n2) Mobile number\n3) House/shop number, gali, area\n4) Qareebi nishani\n5) City\n6) Kitne piece')}>Order form copy karein (customer ko bhejein)</button>
        <textarea className={inp} rows={4} placeholder="Customer ka jawab yahan paste karein" value={chat} onChange={(e) => setChat(e.target.value)} />
        <button type="button" className={btn + ' w-full'} disabled={reading || chat.trim().length < 10} onClick={readChat}>{reading ? 'Parh raha hai…' : 'Form khud bharein'}</button>
      </div>

      <div className={card}>
        <h2 className="font-bold">1) Customer</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className={inp} placeholder="Customer ka naam" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className={inp} inputMode="tel" placeholder="Mobile (0300 1234567)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </div>
        <select className={inp} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>{[...pakistanCities, 'Dusra'].map((c) => <option key={c}>{c}</option>)}</select>
        <textarea className={inp} rows={3} placeholder="Mukammal address (house/shop no., gali/block, area/town, nishani)" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        <div className="space-y-1 rounded-xl bg-black/5 p-3 text-sm">
          <p className="font-semibold">{missing.length === 0 ? '✅ Address mukammal lagta hai' : `⚠️ Address mein ${missing.length} cheez${missing.length > 1 ? 'ein' : ''} baqi`}</p>
          {checks.map((c) => <p key={c.label} className={c.ok ? 'text-green-800' : c.required ? 'text-red-700' : 'text-amber-700'}>{c.ok ? '✅' : c.required ? '❌' : '➖'} {c.label}{!c.required && !c.ok ? ' (behtar hai)' : ''}</p>)}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
          <button type="button" className="rounded-full bg-black/5 px-3 py-2" onClick={() => setF({ ...f, address: cleanAddress(f.address) })}>Address saaf karein</button>
          <button type="button" className="rounded-full bg-black/5 px-3 py-2" onClick={() => copyAsk(askAddressText(f.name, f.address, f.city, f.phone))}>Kami wala message copy</button>
        </div>
      </div>

      <div className={card}>
        <h2 className="font-bold">2) Saman aur qeemat</h2>
        {items.map((it, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-black/10 p-2">
            <select className={inp} value={it.productId} onChange={(e) => pickProduct(i, e.target.value)}>
              <option value="">— Dusra item (naam khud likhein) —</option>
              {products.filter((p) => !p.hidden).map((p) => <option key={p.id} value={p.id}>{String(p.name).trim()} · Rs {curPrice(p)}</option>)}
            </select>
            <div className="grid grid-cols-[1fr_60px_90px] gap-2">
              <input className={inp} placeholder="Item ka naam" value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} />
              <input className={inp} inputMode="numeric" placeholder="Qty" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} />
              <input className={inp} inputMode="numeric" placeholder="Rs ek ki" value={it.price} onChange={(e) => setItem(i, { price: e.target.value })} />
            </div>
            {items.length > 1 && <button type="button" className="text-xs font-semibold text-red-600" onClick={() => setItems(items.filter((_, j) => j !== i))}>Hatayen</button>}
          </div>
        ))}
        {items.length < 5 && <button type="button" className="text-sm font-semibold text-brand-600" onClick={() => setItems([...items, { productId: '', name: '', qty: '1', price: '' }])}>+ Aur item</button>}
        <input className={inp} inputMode="numeric" placeholder={`Delivery charge (khali = khud: ${sub >= 5000 ? 'Rs 0' : 'Rs 250'})`} value={f.delivery} onChange={(e) => setF({ ...f, delivery: e.target.value })} />
        <div className="grid grid-cols-3 gap-2 text-sm font-semibold">
          {([['cod', 'COD'], ['advance', 'Advance mila'], ['paid', 'Poori payment']] as const).map(([k, l]) => <button key={k} type="button" onClick={() => setF({ ...f, pay: k })} className={'rounded-xl border px-2 py-2 ' + (f.pay === k ? 'border-brand-500 bg-orange-50 text-brand-600' : 'border-black/10 text-black/60')}>{l}</button>)}
        </div>
        {f.pay === 'advance' && <input className={inp} inputMode="numeric" placeholder="Advance kitna mila (Rs)" value={f.advance} onChange={(e) => setF({ ...f, advance: e.target.value })} />}
        <input className={inp} placeholder="Note (optional): jaise 'shaam ko delivery'" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        <p className="text-sm">Items Rs {sub.toLocaleString('en-PK')} + delivery Rs {delivery} = <b>Rs {total.toLocaleString('en-PK')}</b>{f.pay === 'advance' && n(f.advance) > 0 ? ` · parcel par COD Rs ${Math.max(0, total - n(f.advance)).toLocaleString('en-PK')}` : ''}</p>
        {f.pay !== 'cod' && <p className="text-xs text-amber-700">Courier ko dene se pehle yaad rakhein: COD ki rakam kam hai (advance/payment kaat kar).</p>}
        <button className={btn + ' w-full'} disabled={busy} onClick={save}>{busy ? 'Save ho raha hai…' : 'Order save karein aur confirmation tayyar karein'}</button>
      </div>
      {done && <ConfirmCard order={done} api={api} setMsg={setMsg} onClose={() => { setDone(null); setF(blank); setItems([{ productId: '', name: '', qty: '1', price: '' }]) }} onStatus={onCreated} />}
    </section>
  )
}

// ---------- Returns & complaints filed by customers on the Track page ----------
const REQ_TYPE_LABEL: Record<string, string> = { damaged: 'Saman kharab / toota hua', wrong: 'Galat item', return: 'Return / exchange', late: 'Delivery mein der', other: 'Koi aur masla' }
const REQ_STATUS_LABEL: Record<string, string> = { new: 'Naya', review: 'Jaanch', approved: 'Manzoor', rejected: 'Reject', done: 'Mukammal' }
const REQ_STATUS_COLOR: Record<string, string> = { new: 'bg-red-100 text-red-800', review: 'bg-amber-100 text-amber-800', approved: 'bg-green-100 text-green-800', rejected: 'bg-black/10 text-black/60', done: 'bg-sky-100 text-sky-800' }
/** Ready replies (editable). The same text is shown to the customer on the Track page and can be sent on WhatsApp. */
function requestReplies(r: P): Array<[string, string, string]> {
  const hi = `Assalam o Alaikum ${r.name || ''}!`
  const tk = `(Ticket ${r.id}, Order ${r.order_id})`
  return [
    ['Mil gayi', `${hi} Aap ki shikayat ${tk} mil gayi hai. Hum jaanch kar ke 24 ghante ke andar aap ko batayein ge. Aap ke sabr ka shukriya.`, 'review'],
    ['Photo/video maangein', `${hi} ${tk} Barae meharbani saman aur box ki 2-3 saaf photos ya chhoti video WhatsApp par bhej dein, taake hum jaldi hal kar sakein.`, 'review'],
    ['Naya/sahi item bhejein', `${hi} Maazrat, aap ka masla ${tk} manzoor ho gaya ✅ Hum aap ko naya/sahi item bhej rahe hain, delivery ka kharcha hamari taraf se. Dispatch hote hi tracking number bhej dein ge.`, 'approved'],
    ['Return manzoor', `${hi} Aap ki return request ${tk} manzoor ho gayi ✅ Item ko unused aur original packing mein rakhein. Pickup/courier ka tareeqa hum abhi WhatsApp par bata rahe hain. Item wapas milte hi aap ki raqam wapas kar di jaye gi.`, 'approved'],
    ['Paisa wapas ho gaya', `${hi} Aap ki raqam wapas bhej di gayi hai ✅ ${tk} Hamare saath khareedari karne ka shukriya, hum behtar khidmat ki koshish karte rahein ge.`, 'done'],
    ['Delivery mein der', `${hi} Delivery mein der ke liye maazrat ${tk}. Hum courier se aaj hi status check kar ke aap ko batate hain. Aap ka order jald pohancha diya jaye ga.`, 'review'],
    ['Reject (wajah likhein)', `${hi} Maazrat, aap ki request ${tk} abhi hamari policy ke mutabiq manzoor nahi ho sakti. Wajah: ____. Aap ko koi sawal ho to hamein WhatsApp par bata dein.`, 'rejected'],
  ]
}
function RequestsTab({ api, inp, setMsg }: { api: (path: string, body?: unknown) => Promise<any>; inp: string; setMsg: (m: string) => void }) {
  const [list, setList] = useState<P[] | null>(null)
  const [filter, setFilter] = useState<'open' | 'approved' | 'done' | 'rejected' | 'all'>('open')
  const [reply, setReply] = useState<Record<string, string>>({})
  const [photo, setPhoto] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const load = async () => { try { setList(await api('/api/requests')) } catch (e: any) { setMsg('❌ ' + e.message) } }
  useEffect(() => { load() }, [])
  const save = async (r: P, status: string, text?: string) => {
    setBusy(r.id)
    try { await api('/api/requests/update', { id: r.id, status, reply: text ?? reply[r.id] ?? r.reply ?? '' }); await load(); setMsg('✅ Save ho gaya (customer ko Track page par nazar aaye ga)') } catch (e: any) { setMsg('❌ ' + e.message) } finally { setBusy('') }
  }
  const showPhoto = async (id: string) => { try { const d = await api('/api/request-photo', { id }); setPhoto((x) => ({ ...x, [id]: d.photo || '' })) } catch (e: any) { setMsg('❌ ' + e.message) } }
  const isOpen = (r: P) => r.status === 'new' || r.status === 'review'
  const all = list || []
  const counts = { open: all.filter(isOpen).length, approved: all.filter((r) => r.status === 'approved').length, done: all.filter((r) => r.status === 'done').length, rejected: all.filter((r) => r.status === 'rejected').length }
  const shown = all.filter((r) => (filter === 'all' ? true : filter === 'open' ? isOpen(r) : r.status === filter))
  const chip = (k: typeof filter, label: string, c?: number) => <button key={k} type="button" onClick={() => setFilter(k)} className={'rounded-full px-3 py-1.5 text-sm font-semibold ' + (filter === k ? 'bg-brand-500 text-white' : 'bg-black/5 text-black/70')}>{label}{c !== undefined ? ` (${c})` : ''}</button>
  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900"><b>↩️ Return aur complaints.</b> Customer Track page par order ID + phone daal kar request bhejta hai (photo ke saath bhi). Yahan aap jawab likhte hain, jo customer ko Track page par nazar aata hai, aur WhatsApp par bhi bhej sakte hain. Policy: 7 din ke andar, item unused aur original packing mein, galat ya kharab item free replace.</div>
      <div className="flex flex-wrap gap-2">{chip('open', 'Khuli', counts.open)}{chip('approved', 'Manzoor', counts.approved)}{chip('done', 'Mukammal', counts.done)}{chip('rejected', 'Reject', counts.rejected)}{chip('all', 'Sab')}<button className="px-2 text-sm font-semibold text-brand-600" onClick={load}>🔄</button></div>
      {list === null ? <p className="text-sm text-black/50">Load ho raha hai…</p> : shown.length === 0 ? <p className="text-sm text-black/50">Is filter mein koi request nahi.</p> : shown.map((r) => {
        const text = reply[r.id] ?? r.reply ?? ''
        return (
          <div key={r.id} className={'space-y-2 rounded-2xl border p-4 text-sm ' + (r.status === 'new' ? 'border-red-300 bg-red-50/40' : 'border-black/10')}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><div className="font-bold">{r.id} · {REQ_TYPE_LABEL[r.type] || r.type}</div><div className="text-black/60">Order {r.order_id} · {r.name || '—'} · {r.phone || ''} · Rs {Number(r.total || 0).toLocaleString('en-PK')} ({r.order_status})</div></div>
              <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ' + (REQ_STATUS_COLOR[r.status] || '')}>{REQ_STATUS_LABEL[r.status] || r.status}</span>
            </div>
            <p className="whitespace-pre-line rounded-lg bg-black/5 px-3 py-2">{r.details}</p>
            <p className="text-xs text-black/50">{new Date(r.created_at).toLocaleString()}</p>
            {r.has_photo ? (photo[r.id] ? <img src={photo[r.id]} alt="" className="max-h-72 rounded-xl" /> : <button className="font-semibold text-sky-700" onClick={() => showPhoto(r.id)}>📷 Customer ki photo dekhein</button>) : <p className="text-xs text-black/40">Photo nahi lagayi (WhatsApp par maang sakte hain)</p>}
            <details>
              <summary className="cursor-pointer font-semibold text-purple-700">Tayyar jawab chunein</summary>
              <div className="mt-2 flex flex-wrap gap-2">{requestReplies(r).map(([l, t, st]) => <button key={l} type="button" className="rounded-full bg-purple-50 px-3 py-1.5 font-semibold text-purple-800" onClick={() => { setReply((x) => ({ ...x, [r.id]: t })); if (r.status === 'new' && st) setMsg('Jawab bhar diya. Save dabane par status "' + REQ_STATUS_LABEL[st] + '" ho jaye ga.') }}>{l}</button>)}</div>
            </details>
            <textarea className={inp} rows={4} placeholder="Customer ko jawab (Track page par nazar aata hai)" value={text} maxLength={500} onChange={(e) => setReply((x) => ({ ...x, [r.id]: e.target.value }))} />
            <div className="flex flex-wrap gap-1.5">
              {(['review', 'approved', 'done', 'rejected'] as const).map((st) => <button key={st} type="button" disabled={busy === r.id} onClick={() => save(r, st, text)} className={'rounded-full px-3 py-1.5 text-xs font-bold ' + (r.status === st ? REQ_STATUS_COLOR[st] : 'border border-black/15 text-black/70')}>Save: {REQ_STATUS_LABEL[st]}</button>)}
            </div>
            {r.phone && text && <a className="block rounded-full bg-[#25D366] px-4 py-2.5 text-center font-semibold text-white" target="_blank" rel="noreferrer" href={waLinkFor(r.phone, text)}>📲 WhatsApp par jawab bhejein</a>}
          </div>
        )
      })}
    </section>
  )
}

type HonestBulk = { grade: 'keep' | 'clear' | keyof typeof HONEST_GRADES; checked: 'keep' | 'yes' | 'no'; scope: 'all' | 'missing' }
/** Applies the chosen Honest Card status to many products at once (never touches the texts the owner wrote per product). */
function applyHonestBulk(list: P[], o: HonestBulk): P[] {
  return list.map((p) => {
    if (o.scope === 'missing' && p.honest && (p.honest.grade || p.honest.checked)) return p
    const h: P = { ...(p.honest || {}) }
    if (o.grade === 'clear') delete h.grade
    else if (o.grade !== 'keep') h.grade = o.grade
    if (o.checked === 'yes') h.checked = true
    else if (o.checked === 'no') delete h.checked
    const next: P = { ...p }
    if (!h.grade && !h.checked && !h.forWho && !h.notFor && !h.tested) delete next.honest
    else next.honest = h
    return next
  })
}

function Admin() {
  const [key, setKey] = useState('')
  const [products, setProducts] = useState<P[] | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [imgs, setImgs] = useState<string[]>([])
  const [cat, setCat] = useState('c-electronics')
  const [price, setPrice] = useState('')
  const [sale, setSale] = useState('')
  const [stock, setStock] = useState('20')
  const [feat, setFeat] = useState(true)
  const [f, setF] = useState(empty)
  const [tab, setTab] = useState<'products' | 'orders' | 'sales' | 'customers' | 'reviews' | 'visitors' | 'chats' | 'teach' | 'offers' | 'categories' | 'deals' | 'price' | 'leads' | 'coach' | 'offline' | 'requests' | 'address'>('products')
  const [orders, setOrders] = useState<P[] | null>(null)
  const knownNew = useRef<number | null>(null)
  const [customers, setCustomers] = useState<P[] | null>(null)
  const [reviews, setReviews] = useState<P[] | null>(null)
  const [q, setQ] = useState('')
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  const [stats, setStats] = useState<P | null>(null)
  const [chats, setChats] = useState<P[] | null>(null)
  const [notes, setNotes] = useState<P[] | null>(null)
  const [subs, setSubs] = useState<P[] | null>(null)
  const [cats, setCats] = useState<P[]>([])
  const [cName, setCName] = useState('')
  const [cUr, setCUr] = useState('')
  const [cImg, setCImg] = useState('')
  const [offerMsg, setOfferMsg] = useState('')
  const [noteQ, setNoteQ] = useState('')
  const [noteA, setNoteA] = useState('')
  const [shareFor, setShareFor] = useState<P | null>(null)
  const [fmt, setFmt] = useState<Fmt>('story')
  const [shareImg, setShareImg] = useState('')
  const [shareBlob, setShareBlob] = useState<Blob | null>(null)
  const [caption, setCaption] = useState('')
  const [details, setDetails] = useState('')
  const [ds, setDs] = useState<Record<string, P>>({})
  const [views, setViews] = useState<Record<string, P> | null>(null)
  const [hOff, setHOff] = useState<number | null>(null)
  const [hb, setHb] = useState<HonestBulk>({ grade: 'keep', checked: 'keep', scope: 'missing' })
  const [sortBy, setSortBy] = useState<'new' | 'views'>('new')
  const [dsNew, setDsNew] = useState<DsForm>(emptyDs)
  const [dsEdit, setDsEdit] = useState<DsForm>(emptyDs)
  const [sentDs, setSentDs] = useState<string[]>([])
  const [deals, setDeals] = useState<P | null>(null)
  const [dOn, setDOn] = useState(false)
  const [dTiers, setDTiers] = useState<Array<{ qty: string; percent: string }>>([{ qty: '2', percent: '5' }, { qty: '3', percent: '10' }])
  const [cbTitle, setCbTitle] = useState('')
  const [cbUr, setCbUr] = useState('')
  const [cbSel, setCbSel] = useState<string[]>([])
  const [cbPrice, setCbPrice] = useState('')
  const [cbHours, setCbHours] = useState('')
  const [cbLook, setCbLook] = useState<'red' | 'clean'>('clean')
  const [vidUrl, setVidUrl] = useState('')
  const [vidFile, setVidFile] = useState<VFile>(null)
  const [editing, setEditing] = useState<P | null>(null)
  const [ef, setEf] = useState<P>({})
  const [eKeep, setEKeep] = useState<string[]>([])
  const [eNew, setENew] = useState<string[]>([])
  const [eDetails, setEDetails] = useState('')
  const [eVidUrl, setEVidUrl] = useState('')
  const [eVidFile, setEVidFile] = useState<VFile>(null)
  const [eVidSaved, setEVidSaved] = useState<string | null>(null)

  useEffect(() => { try { setKey(localStorage.getItem('adminKey') || ''); setSentDs(JSON.parse(localStorage.getItem('dsSent') || '[]')) } catch { /* ignore */ } }, [])

  async function api(path: string, body?: unknown) {
    const send = () => fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-admin-key': key, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    let res: Response
    try {
      res = await send()
    } catch {
      // Phone network can drop for a moment: wait a little and try once more.
      await new Promise((r) => setTimeout(r, 1500))
      try { res = await send() } catch { throw new Error('Internet ka masla: request server tak nahi pohanchi. Thori der baad dobara try karein. (List refresh ho gayi hai, dekh lein ke tabdeeli hui ya nahi.)') }
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || `Error ${res.status}`)
    return data
  }
  async function run(label: string, fn: () => Promise<void>) {
    setBusy(true); setMsg(label)
    try { await fn() } catch (e: any) {
      setMsg('❌ ' + e.message)
      if (products) { try { setProducts(await api('/api/products')) } catch { /* still offline */ } }
    }
    setBusy(false)
  }
  const login = () => run('Login ho raha hai…', async () => {
    try { localStorage.setItem('adminKey', key); localStorage.setItem('mt-owner', '1') } catch { /* ignore */ }
    const cs: P[] = await api('/api/categories')
    setCats(cs); setCat((c) => (cs.some((x) => x.id === c) ? c : cs[0]?.id || c))
    setProducts(await api('/api/products')); setMsg(''); loadDs(); loadViews(); loadHijri()
  })
  const toggleBlock = (o: P) => confirm(o.blocked ? 'Is number ko unblock karein?' : `${o.phone} ko block karein? Is number ke aage ke orders khud "cancelled" mark ho jayenge (customer ko pata nahi chalega).`) && run('Update ho raha hai…', async () => {
    await api(o.blocked ? '/api/unblock' : '/api/block', { phone: o.phone })
    setOrders(await api('/api/orders')); setMsg('✅ Ho gaya')
  })
  const loadSubs = () => run('Numbers load ho rahe hain…', async () => {
    setSubs(await api('/api/admin-subs'))
    setOfferMsg((m) => m || `Assalam o Alaikum! Mughal Treasure Tech ki taraf se aaj ka offer: (yahan offer likhein). Dekhein: ${location.origin}\nAgar ye messages nahi chahiye to STOP likh dein.`)
    setMsg('')
  })
  const delSub = (c: P) => confirm(`${c.phone} ko list se hata dein?`) && run('Delete ho raha hai…', async () => {
    await api('/api/sub-delete', { phone10: c.phone10 })
    setSubs((subs || []).filter((x) => x.phone10 !== c.phone10)); setMsg('✅ Hata diya')
  })
  const subsCsv = () => {
    const csv = ['Phone,Date', ...(subs || []).map((c) => `${c.phone},${c.ts}`)].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'whatsapp-offers-numbers.csv'; a.click()
  }
  const loadNotes = () => run('Load ho raha hai…', async () => { setNotes(await api('/api/admin-notes')); setMsg('') })
  const addNote = () => run('Save ho raha hai…', async () => {
    await api('/api/note-add', { q: noteQ, a: noteA })
    setNoteQ(''); setNoteA(''); setNotes(await api('/api/admin-notes')); setMsg('✅ AI ne ye jawab sikh liya, ab se wo isi ke mutabiq jawab degi.')
  })
  const delNote = (n: P) => confirm('Ye jawab hata dein?') && run('Delete ho raha hai…', async () => {
    await api('/api/note-delete', { id: n.id })
    setNotes((notes || []).filter((x) => x.id !== n.id)); setMsg('✅ Hata diya')
  })
  const loadChats = () => run('Chats load ho rahe hain…', async () => { setChats(await api('/api/admin-chats')); setMsg('') })
  // New-order alert: while the admin page is open, check every minute; beep + banner + count on the Orders tab when a new one arrives.
  const pollOrders = async () => {
    try {
      const list: P[] = await api('/api/orders'); setOrders(list)
      const n = list.filter((o) => o.status === 'new').length
      if (knownNew.current !== null && n > knownNew.current) {
        setMsg(`🔔 ${n - knownNew.current} naya order aaya! Orders tab dekhein.`)
        try { const AC = (window as any).AudioContext || (window as any).webkitAudioContext; const c = new AC(); const o = c.createOscillator(); const g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.25, c.currentTime); o.start(); o.stop(c.currentTime + 0.4); navigator.vibrate?.(250) } catch { /* sound is optional */ }
      }
      knownNew.current = n
      document.title = n ? `(${n}) Admin - Mughal Treasure Tech` : 'Admin - Mughal Treasure Tech'
    } catch { /* offline: try again next minute */ }
  }
  useEffect(() => {
    if (!products) return
    pollOrders()
    const t = setInterval(pollOrders, 60000)
    return () => clearInterval(t)
  }, [!!products])
  const newOrders = (orders || []).filter((o) => o.status === 'new').length
  const loadOrders = () => run('Orders load ho rahe hain…', async () => { setOrders(await api('/api/orders')); setMsg('') })
  const loadCustomers = () => run('Customers load ho rahe hain…', async () => { setCustomers(await api('/api/customers')); setMsg('') })
  const loadReviews = () => run('Reviews load ho rahe hain…', async () => { setReviews(await api('/api/admin-reviews')); setMsg('') })
  const loadHijri = async () => { try { const r = await fetch('/api/site-settings', { cache: 'no-store' }); const d = await r.json(); setHOff(typeof d.hijriOffset === 'number' ? d.hijriOffset : DEFAULT_HIJRI_OFFSET) } catch { setHOff(DEFAULT_HIJRI_OFFSET) } }
  const setHijri = async (v: number) => { try { await api('/api/site-settings', { hijriOffset: v }); setHOff(v); setMsg('✅ Islami date badal gayi (website par 5 minute tak mein nazar aaye gi).') } catch (e: any) { setMsg('❌ ' + e.message) } }
  const bulkHonest = async () => {
    const list = products || []
    const next = applyHonestBulk(list, hb)
    const changed = next.filter((p, i) => JSON.stringify(p.honest || null) !== JSON.stringify(list[i].honest || null)).length
    if (hb.grade === 'keep' && hb.checked === 'keep') return setMsg('❌ Pehle koi status chunein (quality ya "check hota hai").')
    if (!changed) return setMsg('Kisi product mein tabdeeli nahi hui (shayad status pehle se laga hai).')
    const g = hb.grade === 'keep' ? '' : hb.grade === 'clear' ? 'quality hatayen' : `quality "${HONEST_GRADES[hb.grade].label}"`
    const c = hb.checked === 'keep' ? '' : hb.checked === 'yes' ? '"dispatch se pehle check ✅" lagayen' : '"check" ka nishan hatayen'
    if (!confirm(`${changed} products par ${[g, c].filter(Boolean).join(' aur ')}?${hb.checked === 'yes' ? '\n\nYe nishan tabhi lagayen jab aap sach mein har piece dispatch se pehle check karte hon.' : ''}`)) return
    await commit(next, {}, `${changed} products par Honest Card status lag gaya (1-2 minute mein site par).`)
  }
  const loadViews = async () => { try { setViews(await api('/api/product-views')) } catch { /* views are optional */ } }
  const loadStats = () => run('Visitors load ho rahe hain…', async () => { setStats(await api('/api/stats')); setMsg('') })
  const loadDs = async () => {
    try { const rows: P[] = await api('/api/dropship'); const m: Record<string, P> = {}; rows.forEach((r) => { m[r.product_id] = r }); setDs(m) } catch { /* dropship info is optional */ }
  }
  const dsValid = (v: DsForm) => !v.on || Number(v.cost) > 0
  const saveDs = async (productId: string, v: DsForm, had: boolean) => {
    try {
      if (v.on) await api('/api/dropship', { productId, supplier: v.supplier.trim(), phone: v.phone.trim(), link: v.link.trim(), cost: Number(v.cost), profit: Number(v.profit) || 0 })
      else if (had) await api('/api/dropship', { productId, remove: true })
      await loadDs()
    } catch (e: any) { setMsg('⚠️ Product save ho gaya, lekin dropship ki maloomat save nahi hui: ' + e.message) }
  }
  const markSent = (id: string) => {
    const next = sentDs.includes(id) ? sentDs.filter((x) => x !== id) : [...sentDs, id]
    setSentDs(next); try { localStorage.setItem('dsSent', JSON.stringify(next)) } catch { /* ignore */ }
  }
  const supplierText = (o: P, lines: P[], cod: number) => [
    `📦 Dropship order — ${o.id}`,
    ...lines.map(({ i }) => `Product: ${String(i.name).replace(/ \(Qty deal.*\)$/, '')} × ${i.qty}`),
    `Customer: ${o.name}`, `Phone: ${o.phone}`, `Address: ${o.address}, ${o.city}`,
    `COD wasool karna hai: Rs ${cod.toLocaleString()}`, ...(o.notes ? [`Note: ${o.notes}`] : []),
  ].join('\n')
  const copyText = async (t: string) => { try { await navigator.clipboard.writeText(t); setMsg('✅ Copy ho gaya. Ab supplier ke app mein paste karein.') } catch { setMsg('Copy nahi hua, haath se copy kar lein.') } }
  const go = (t: 'products' | 'orders' | 'sales' | 'customers' | 'reviews' | 'visitors' | 'chats' | 'teach' | 'offers' | 'categories' | 'deals' | 'price' | 'leads' | 'coach' | 'offline' | 'requests' | 'address') => {
    setTab(t)
    if (t === 'orders' || t === 'sales') loadOrders()
    if (t === 'customers') loadCustomers()
    if (t === 'reviews') loadReviews()
    if (t === 'visitors') loadStats()
    if (t === 'products') loadViews()
    if (t === 'chats') loadChats()
    if (t === 'teach') loadNotes()
    if (t === 'offers') loadSubs()
    if (t === 'deals') loadDeals()
    if (t === 'categories') run('Categories load ho rahi hain…', async () => { setCats(await api('/api/categories')); setMsg('') })
  }
  const reviewStatus = (r: P, status: string) => run('Update ho raha hai…', async () => {
    await api('/api/review-status', { id: r.id, status })
    setReviews((reviews || []).map((x) => (x.id === r.id ? { ...x, status } : x))); setMsg('✅ Update ho gaya')
  })
  const reviewDelete = (r: P) => confirm('Ye review delete karein?') && run('Delete ho raha hai…', async () => {
    await api('/api/review-delete', { id: r.id })
    setReviews((reviews || []).filter((x) => x.id !== r.id)); setMsg('✅ Delete ho gaya')
  })
  const downloadCsv = () => {
    const rows = [['Name', 'Phone', 'City', 'Address', 'Orders', 'Total spent', 'Last order'], ...(customers || []).map((c) => [c.name, c.phone, c.city, c.address, c.orders, c.spent, c.last_order])]
    const csv = rows.map((r) => r.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = 'customers.csv'; a.click()
  }
  const setStatus = (o: P, status: string, tracking?: string) => run('Status update ho raha hai…', async () => {
    await api('/api/order-status', { id: o.id, status, tracking })
    setOrders((orders || []).map((x) => (x.id === o.id ? { ...x, status, tracking: tracking ?? x.tracking } : x))); setMsg('✅ Update ho gaya')
  })
  const wa = (ph: string) => 'https://wa.me/' + ph.replace(/\D/g, '').replace(/^0/, '92')
  const msgFor = (o: P) => {
    const m: Record<string, string> = {
      new: `Assalam o Alaikum ${o.name}, aap ka order ${o.id} hamein mil gaya hai. Shukriya!`,
      confirmed: thankYouText(o, false),
      packed: `Assalam o Alaikum ${o.name}, aap ka order ${o.id} pack ho gaya hai aur jald dispatch hoga.`,
      dispatched: `Assalam o Alaikum ${o.name}, aap ka order ${o.id} PostEx se dispatch ho gaya hai.${o.tracking ? ' Tracking number: ' + o.tracking + '.' : ''}`,
      delivered: `Assalam o Alaikum ${o.name}, aap ka order ${o.id} deliver ho gaya hai. Shukriya, Mughal Treasure Tech ko chunne ka!`,
      cancelled: `Assalam o Alaikum ${o.name}, aap ka order ${o.id} cancel ho gaya hai.`,
    }
    return `${m[o.status] || ''}\nOrder track karein: ${location.origin}/track?id=${o.id}`
  }
  const live = (orders || []).filter((o) => o.status !== 'cancelled')
  const since = (d: number) => live.filter((o) => Date.now() - new Date(o.created_at).getTime() < d * 864e5)
  const sum = (l: P[]) => l.reduce((a, o) => a + o.total, 0)
  const top: Record<string, number> = {}
  live.forEach((o) => o.items.forEach((i: P) => { top[i.name] = (top[i.name] || 0) + i.qty }))
  const pick = async (files: FileList | null) => {
    if (!files) return
    setImgs(await Promise.all(Array.from(files).slice(0, 4).map(shrink)))
  }
  const generate = () => run('AI likh raha hai (10-30 second)…', async () => {
    const nm = f.name.trim()
    if (!nm && !imgs.length) throw new Error('Pehle product ka naam likhein ya photo select karein')
    const d = await api('/api/describe', { name: nm, details, image: nm ? undefined : imgs[0], hint: (cats.find((c) => c.id === cat)?.name || 'product').toLowerCase() })
    setF({ ...f, name: d.name || f.name, nameUr: d.nameUr || f.nameUr, shortDescription: d.shortDescription, description: d.description, highlights: d.highlights.join('\n') })
    setMsg('✅ Tayyar. Ab check karke edit kar lein.')
  })
  const commit = (list: P[], images: Record<string, string> = {}, done: string, newCats?: P[], videos: Record<string, string> = {}) => {
    let ok = false
    return run('Publish ho raha hai…', async () => {
      await api('/api/commit', { products: list, images, ...(Object.keys(videos).length ? { videos } : {}), ...(newCats ? { categories: newCats } : {}) })
      setProducts(list); if (newCats) setCats(newCats); setMsg('✅ ' + done); ok = true
    }).then(() => ok)
  }
  const setCategory = (p: P, id: string) => commit((products || []).map((x) => (x.id === p.id ? { ...x, categoryId: id } : x)), {}, 'Category badal gayi (1-2 minute mein site par).')
  const addCategory = () => run('Category ban rahi hai…', async () => {
    const name = cName.trim()
    if (!name) throw new Error('Category ka naam likhein')
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'cat-' + Date.now().toString(36)
    const taken = new Set(cats.map((c) => c.slug)); let slug = base; let n = 2
    while (taken.has(slug)) slug = `${base}-${n++}`
    const images: Record<string, string> = {}; let image = '/img/cat-default.webp'
    if (cImg) { images[`public/img/cat-${slug}.webp`] = cImg.split(',')[1]; image = `/img/cat-${slug}.webp` }
    const next = [...cats, { id: 'c-' + slug, slug, name, nameUr: cUr.trim() || name, image }]
    await api('/api/commit', { products: products || [], images, categories: next })
    setCats(next); setCName(''); setCUr(''); setCImg(''); setMsg('✅ Category ban gayi. 1-2 minute mein site par nazar aayegi.')
  })
  const renameCategory = (c: P) => {
    const nn = prompt('Category ka naam:', c.name); if (nn === null || !nn.trim()) return
    const nu = prompt('Urdu naam (khali = wahi naam):', c.nameUr === c.name ? '' : c.nameUr); if (nu === null) return
    const next = cats.map((x) => (x.id === c.id ? { ...x, name: nn.trim(), nameUr: nu.trim() || nn.trim() } : x))
    run('Save ho raha hai…', async () => { await api('/api/commit', { products: products || [], images: {}, categories: next }); setCats(next); setMsg('✅ Naam badal gaya (1-2 minute mein site par).') })
  }
  const delCategory = (c: P) => {
    const n = (products || []).filter((p) => p.categoryId === c.id).length
    if (n) return setMsg(`❌ Is category mein ${n} products hain. Pehle unhein kisi doosri category mein bhej dein.`)
    if (cats.length <= 1) return setMsg('❌ Kam az kam ek category zaroori hai.')
    if (!confirm(`"${c.name}" category delete karein?`)) return
    const next = cats.filter((x) => x.id !== c.id)
    run('Delete ho rahi hai…', async () => { await api('/api/commit', { products: products || [], images: {}, categories: next }); setCats(next); setMsg('✅ Category hat gayi (1-2 minute mein site se).') })
  }
  const publish = async () => {
    if (!imgs.length || !f.name || !price) return setMsg('Photo, naam aur qeemat zaroori hain.')
    if (!dsValid(dsNew)) return setMsg('❌ Dropship ke liye supplier ki qeemat likhein.')
    const slug = f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) + '-' + Date.now().toString(36).slice(-4)
    const images: Record<string, string> = {}
    const videos: Record<string, string> = {}
    imgs.forEach((d, i) => { images[`public/img/${slug}-${i + 1}.webp`] = d.split(',')[1] })
    let video: string | null = null
    try { video = resolveVideo(vidUrl, vidFile, slug, videos) } catch (e: any) { return setMsg('❌ ' + e.message) }
    const p: P = {
      id: 'p-' + Date.now(), slug, name: f.name, nameUr: f.nameUr || f.name, categoryId: cat,
      images: imgs.map((_, i) => `/img/${slug}-${i + 1}.webp`),
      shortDescription: f.shortDescription, description: f.description,
      highlights: f.highlights.split('\n').map((s) => s.trim()).filter(Boolean),
      ...(f.botInfo.trim() ? { botInfo: f.botInfo.trim() } : {}),
      price: Number(price), salePrice: sale ? Number(sale) : null, stock: Number(stock) || 0,
      rating: 0, reviews: 0, featured: feat, isNew: true, createdAt: new Date().toISOString().slice(0, 10),
      ...(video ? { video } : {}),
    }
    try { const ob = await makeOgCard(p, imgs[0]); images[`public/img/og-${slug}.jpg`] = await blobToB64(ob); p.og = `/img/og-${slug}.jpg` } catch { /* link preview picture is optional */ }
    try { const mp = `/img/${metaImageName(slug)}.jpg`; images['public' + mp] = await metaJpegB64(imgs[0]); p.metaImage = mp } catch { /* WhatsApp catalog picture is optional */ }
    commit([p, ...(products || [])], images, 'Publish ho gaya! 1-2 minute mein site par nazar aayega.', undefined, videos).then((ok) => {
      if (!ok) return
      if (dsNew.on) saveDs(p.id, dsNew, false)
      setImgs([]); setF(empty); setPrice(''); setSale(''); setFeat(true); setDetails(''); setVidUrl(''); setVidFile(null); setDsNew(emptyDs)
    })
  }
  const del = (p: P) => confirm(`"${p.name}" delete karein?`) && commit((products || []).filter((x) => x.id !== p.id), {}, 'Delete ho gaya (1-2 minute mein site se hat jayega).')
  useEffect(() => {
    if (!shareFor) return
    let dead = false; let url = ''
    setShareImg(''); setShareBlob(null)
    ;(shareFor._poster ? makeComboPoster(shareFor._poster, fmt) : makeCard(shareFor, fmt)).then((b) => { if (dead) return; url = URL.createObjectURL(b); setShareBlob(b); setShareImg(url) }).catch(() => setMsg('❌ Share image nahi ban saki.'))
    return () => { dead = true; if (url) URL.revokeObjectURL(url) }
  }, [shareFor, fmt])
  const openShare = (p: P) => { setCaption(makeCaption(p)); setShareFor(p) }
  const fileName = () => `${shareFor?.slug || 'product'}-${fmt}.jpg`
  const downloadShare = () => { if (!shareImg) return; const a = document.createElement('a'); a.href = shareImg; a.download = fileName(); a.click() }
  const copyCaption = async () => { try { await navigator.clipboard.writeText(caption); setMsg('✅ Caption copy ho gaya.') } catch { setMsg('Caption copy nahi hua, haath se copy kar lein.') } }
  const doShare = async () => {
    if (!shareBlob) return
    const file = new File([shareBlob], fileName(), { type: 'image/jpeg' })
    const nav = navigator as any
    if (nav.canShare && nav.canShare({ files: [file] })) {
      try { await nav.share({ files: [file], text: caption }); return } catch (e: any) { if (e?.name === 'AbortError') return }
    }
    downloadShare(); await copyCaption()
    setMsg('Is browser mein direct share nahi hota: image download ho gayi aur caption copy ho gaya. WhatsApp ya Facebook mein jaa kar image lagayein aur caption paste karein.')
  }
  const shareUrl = () => location.origin + '/product/' + shareFor?.slug
  const shortText = () => { const pr = shareFor ? curPrice(shareFor) : 0; return `🔥 ${shareFor?.name} — ${money(pr)}\n✅ Jo dikhaya wohi milay ga • 7-Day Easy Return\n✅ Cash on Delivery all over Pakistan` }
  const shareLink = async () => {
    const nav = navigator as any
    if (nav.share) { try { await nav.share({ title: shareFor?.name, text: shortText(), url: shareUrl() }); return } catch (e: any) { if (e?.name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(shareUrl()); setMsg('✅ Product ka link copy ho gaya.') } catch { setMsg(shareUrl()) }
  }
  const shareSite = async () => {
    const nav = navigator as any
    const text = `🛍️ Mughal Treasure Tech — Electronics & Kids Items\n✅ Cash on Delivery all over Pakistan\n📲 WhatsApp: ${SITE.phoneDisplay}`
    if (nav.share) { try { await nav.share({ title: 'Mughal Treasure Tech', text, url: location.origin }); return } catch (e: any) { if (e?.name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(location.origin); setMsg('✅ Website ka link copy ho gaya.') } catch { setMsg(location.origin) }
  }
  const copySite = async () => { try { await navigator.clipboard.writeText(location.origin); setMsg('✅ Website ka link copy ho gaya.') } catch { setMsg(location.origin) } }
  const flash = (p: P) => {
    if (flashOn(p)) { commit((products || []).map((x) => (x.id === p.id ? { ...x, flashPrice: null, flashEnds: null } : x)), {}, 'Flash sale band ho gayi (1-2 minute mein).'); return }
    const base = curPrice(p)
    const fp = prompt(`${p.name}\nFlash sale ki qeemat (abhi Rs ${base}):`, String(Math.round(base * 0.85))); if (fp === null) return
    const hrs = prompt('Flash sale kitne ghante chalegi? (jaise 24)', '24'); if (hrs === null) return
    const f = Number(fp); const h = Number(hrs)
    if (!(f > 0 && f < Number(p.price)) || !(h > 0)) { setMsg('Flash qeemat asli qeemat se kam aur ghante 0 se zyada hone chahiye.'); return }
    commit((products || []).map((x) => (x.id === p.id ? { ...x, flashPrice: f, flashEnds: new Date(Date.now() + h * 3600e3).toISOString() } : x)), {}, `Flash sale shuru! ${h} ghante tak (1-2 minute mein site par nazar aayegi).`)
  }
  const toggleFeatured = (p: P) => commit((products || []).map((x) => (x.id === p.id ? { ...x, featured: !x.featured } : x)), {}, p.featured ? 'Featured se hata diya (1-2 minute mein).' : 'Featured mein add ho gaya (1-2 minute mein).')
  const toggleHide = (p: P) => commit((products || []).map((x) => (x.id === p.id ? { ...x, hidden: !x.hidden } : x)), {}, p.hidden ? 'Product dobara dikhne laga (1-2 minute mein).' : 'Product hide ho gaya (1-2 minute mein store se hat jayega).')
  const loadDeals = () => run('Deals load ho rahi hain…', async () => {
    const d = await api('/api/deals')
    setDeals(d); setDOn(!!d.tiersOn)
    if (d.tiers && d.tiers.length) setDTiers(d.tiers.map((t: P) => ({ qty: String(t.qty), percent: String(t.percent) })))
    setMsg('')
  })
  const saveDeals = (next: P, done: string, images: Record<string, string> = {}) => run('Save ho raha hai…', async () => {
    await api('/api/commit', { products: products || [], images, deals: next })
    setDeals(next); setMsg('✅ ' + done)
  })
  const saveTiers = () => {
    const tiers = dTiers.filter((t) => t.qty.trim() || t.percent.trim()).map((t) => ({ qty: Number(t.qty), percent: Number(t.percent) }))
    if (dOn && !tiers.length) return setMsg('❌ Qty deal on karne ke liye kam az kam ek line likhein.')
    saveDeals({ ...(deals || { combos: [] }), tiersOn: dOn, tiers }, dOn ? 'Zyada lo, kam do on ho gaya (1-2 minute mein site par).' : 'Zyada lo, kam do band ho gaya (1-2 minute mein).')
  }
  const comboRegular = (ids: string[]) => ids.reduce((n, id) => n + curPrice((products || []).find((x) => x.id === id) || { price: 0 }), 0)
  const comboLive = (c: P) => {
    const ps = c.productIds.map((id: string) => (products || []).find((x) => x.id === id))
    if (ps.some((x: P | undefined) => !x || x.hidden || x.stock <= 0)) return 'Site par nahi dikh raha (koi product hide ya stock 0)'
    if (!c.active) return 'Band (pause)'
    if (c.endsAt && Date.parse(c.endsAt) <= Date.now()) return 'Khatam ho gaya'
    return 'Chal raha hai ✅'
  }
  const comboSpec = (c: P): ComboSpec => {
    const ps = c.productIds.map((id: string) => (products || []).find((x) => x.id === id)).filter(Boolean) as P[]
    return { title: c.title, names: ps.map((x) => String(x.name).trim()), imgs: ps.map((x) => x.images[0]), price: Number(c.price), regular: comboRegular(c.productIds), limited: !!c.endsAt, look: c.look === 'clean' ? 'clean' : 'red' }
  }
  // Square picture that the site shows on the combo card / page / link preview.
  const comboPhoto = async (c: P, images: Record<string, string>) => {
    const path = `/img/combo-${c.id}-${Date.now().toString(36).slice(-4)}.jpg`
    images['public' + path] = await blobToB64(await makeComboPoster(comboSpec(c), 'square'))
    return path
  }
  const addCombo = async () => {
    const title = cbTitle.trim(); const price = Number(cbPrice); const hrs = Number(cbHours || 0)
    if (!title) return setMsg('❌ Combo ka naam likhein.')
    if (cbSel.length < 2) return setMsg('❌ Kam az kam 2 products chunein.')
    if (!(price > 0) || price >= comboRegular(cbSel)) return setMsg(`❌ Combo ki qeemat Rs ${comboRegular(cbSel)} se kam honi chahiye.`)
    if (hrs < 0) return setMsg('❌ Ghante sahi likhein.')
    const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'deal'
    const suffix = Date.now().toString(36).slice(-5)
    const c: P = { id: 'cb-' + suffix, slug: `combo-${base}-${suffix}`, title, titleUr: cbUr.trim(), productIds: cbSel, price, look: cbLook, active: true, endsAt: hrs > 0 ? new Date(Date.now() + hrs * 3600e3).toISOString() : null, createdAt: new Date().toISOString().slice(0, 10) }
    const images: Record<string, string> = {}
    try { c.image = await comboPhoto(c, images) } catch { /* the site falls back to the product photos */ }
    saveDeals({ ...(deals || { tiersOn: false, tiers: [] }), combos: [c, ...((deals && deals.combos) || [])] }, 'Combo ban gaya (1-2 minute mein home page par nazar aayega).', images)
    setCbTitle(''); setCbUr(''); setCbSel([]); setCbPrice(''); setCbHours('')
  }
  const refreshPhoto = async (c: P, price?: number, look?: 'red' | 'clean') => {
    const next: P = { ...c, ...(price ? { price } : {}), ...(look ? { look } : {}) }
    const images: Record<string, string> = {}
    try { next.image = await comboPhoto(next, images) } catch { return setMsg('❌ Combo ki picture nahi ban saki.') }
    setCombos((deals?.combos || []).map((x: P) => (x.id === c.id ? next : x)), price ? 'Combo ki qeemat badal gayi (1-2 minute mein).' : look ? 'Combo ka style badal gaya (1-2 minute mein).' : 'Combo ki picture nayi ban gayi (1-2 minute mein).', images)
  }
  const shareCombo = (c: P) => {
    setCaption([
      `🎁 ${c.title} — COMBO DEAL`, `✅ ${comboSpec(c).names.join(' + ')}`,
      `💰 Sirf ${money(c.price)} (alag alag ${money(comboRegular(c.productIds))})`, ...(c.endsAt ? ['⏳ Limited time offer — jaldi karein!'] : []),
      '✅ Jo dikhaya wohi milay ga', '🔁 7-Day Easy Return', '✅ Cash on Delivery — poore Pakistan mein', `📲 Order karein WhatsApp par: ${SITE.phoneDisplay}`, `🛒 ${location.origin}/product/${c.slug}`,
    ].join('\n'))
    setShareFor({ name: c.title, slug: c.slug, price: c.price, _poster: comboSpec(c) })
  }
  const setCombos = (list: P[], done: string, images: Record<string, string> = {}) => saveDeals({ ...(deals as P), combos: list }, done, images)
  const toggleCombo = (c: P) => setCombos((deals?.combos || []).map((x: P) => (x.id === c.id ? { ...x, active: !x.active } : x)), c.active ? 'Combo pause ho gaya (1-2 minute mein).' : 'Combo dobara chalu (1-2 minute mein).')
  const delCombo = (c: P) => confirm(`"${c.title}" combo delete karein?`) && setCombos((deals?.combos || []).filter((x: P) => x.id !== c.id), 'Combo delete ho gaya (1-2 minute mein).')
  const priceCombo = (c: P) => {
    const np = prompt(`${c.title}\nNayi combo qeemat (Rs ${comboRegular(c.productIds)} se kam):`, String(c.price)); if (np === null) return
    const v = Number(np)
    if (!(v > 0) || v >= comboRegular(c.productIds)) return setMsg(`❌ Qeemat Rs ${comboRegular(c.productIds)} se kam honi chahiye.`)
    refreshPhoto(c, v)
  }
  // Ready chat reply with a one-tap order link (customer fills name/address on the site, the order is saved automatically).
  const copyUrdu = async (p: P) => {
    const price = curPrice(p)
    const points = String(p.urduPoints || '').split('\n').map((x) => x.trim()).filter(Boolean)
    const text = [
      `🛍️ ${p.nameUr || p.name}`, p.nameUr ? p.name : '', '',
      ...points.map((x) => `✅ ${x}`), points.length ? '' : null,
      `💰 قیمت: ${price} روپے`,
      price > 5000 ? '🚚 ڈیلیوری مفت' : '🚚 ڈیلیوری خرچہ: 250 روپے',
      '💵 پیسے پارسل ملنے پر دیں', '📦 2 سے 5 دن میں ڈیلیوری', '🔄 7 دن میں آسان واپسی', '',
      '👇 آن لائن آرڈر کے لیے لنک دبائیں', `${location.origin}/checkout?add=${p.slug}`, '',
      '📝 یا یہ لکھ کر بھیج دیں', 'نام:', 'موبائل نمبر:', 'گھر نمبر اور گلی:', 'محلہ یا علاقہ:', 'قریبی مشہور جگہ:', 'شہر:', 'کتنے عدد:', '',
      '🎤 لکھنا مشکل ہو تو آواز میں میسج بھیج دیں', '📱 واٹس ایپ', '0307 8867068',
    ].filter((x, i, a) => x !== null && !(x === '' && a[i - 1] === '')).join('\n')
    try { await navigator.clipboard.writeText(text); setMsg('✅ اردو میسج copy ہو گیا، chat میں paste کریں۔') } catch { setMsg(text) }
  }
  const copyReply = async (p: P) => {
    const link = `${location.origin}/checkout?add=${encodeURIComponent(p.slug)}`
    const text = `Ji, ${String(p.name).trim()} available hai ✅\nQeemat: ${money(curPrice(p))}\nCash on Delivery (2-5 working days), 7-Day Easy Return. Jo dikhaya wohi milay ga.\n\nOrder ke liye ye link kholein, naam aur address likh kar "Place Order" dabayen (1 minute):\n${link}\n\nSawal poochna ho ya chat par order dena ho (awaaz se bhi): ${location.origin}/product/${encodeURIComponent(p.slug)}?chat=1\nWhatsApp: ${SITE.phoneDisplay}`
    try { await navigator.clipboard.writeText(text); setMsg('✅ Reply copy ho gaya, chat mein paste kar dein.') } catch { setMsg(text) }
  }
  const copyCombo = async (c: P) => { const u = location.origin + '/product/' + c.slug; try { await navigator.clipboard.writeText(u); setMsg('✅ Combo ka link copy ho gaya.') } catch { setMsg(u) } }
  const edit = (p: P) => {
    setEditing(p)
    setEf({ urduPoints: p.urduPoints || '', hGrade: p.honest?.grade || '', hChecked: !!p.honest?.checked, hFor: p.honest?.forWho || '', hNot: p.honest?.notFor || '', hTest: p.honest?.tested || '', botInfo: p.botInfo || '', name: p.name || '', nameUr: p.nameUr || '', categoryId: p.categoryId, price: String(p.price ?? ''), sale: p.salePrice ? String(p.salePrice) : '', stock: String(p.stock ?? 0), shortDescription: p.shortDescription || '', description: p.description || '', highlights: (p.highlights || []).join('\n') })
    const r = ds[p.id]; setDsEdit(r ? { on: true, supplier: r.supplier || '', phone: r.phone || '', link: r.link || '', cost: String(r.cost), profit: String(r.profit || 0) } : emptyDs)
    setEKeep([...(p.images || [])]); setENew([]); setEDetails(''); setEVidUrl(''); setEVidFile(null); setEVidSaved(p.video || null)
  }
  const pickMore = async (files: FileList | null) => {
    if (!files) return
    const room = 6 - eKeep.length - eNew.length
    if (room <= 0) return setMsg('❌ Ek product mein zyada se zyada 6 photos.')
    const more = await Promise.all(Array.from(files).slice(0, room).map(shrink))
    setENew((x) => [...x, ...more])
  }
  const aiEdit = () => run('AI likh raha hai (10-30 second)…', async () => {
    if (!String(ef.name || '').trim()) throw new Error('Pehle product ka naam likhein')
    const d = await api('/api/describe', { name: ef.name, details: eDetails, hint: (cats.find((c) => c.id === ef.categoryId)?.name || 'product').toLowerCase() })
    setEf({ ...ef, nameUr: d.nameUr || ef.nameUr, shortDescription: d.shortDescription, description: d.description, highlights: d.highlights.join('\n') })
    setMsg('✅ Naya description tayyar. Check karke "Save" dabayen.')
  })
  const saveEdit = async () => {
    const p = editing; if (!p) return
    const name = String(ef.name || '').trim()
    if (!name) return setMsg('❌ Naam zaroori hai.')
    const np = Number(ef.price); const ns = ef.sale ? Number(ef.sale) : null; const nk = Number(ef.stock)
    if (!(np > 0)) return setMsg('❌ Qeemat sahi likhein.')
    if (ns !== null && !(ns > 0 && ns < np)) return setMsg('❌ Sale price asli qeemat se kam hona chahiye.')
    if (!(nk >= 0)) return setMsg('❌ Stock sahi likhein.')
    if (!dsValid(dsEdit)) return setMsg('❌ Dropship ke liye supplier ki qeemat likhein.')
    if (!eKeep.length && !eNew.length) return setMsg('❌ Kam az kam ek photo rakhein.')
    const images: Record<string, string> = {}; const videos: Record<string, string> = {}
    const stamp = Date.now().toString(36).slice(-5)
    const newPaths = eNew.map((d, i) => { const path = `/img/${p.slug}-${stamp}${i + 1}.webp`; images['public' + path] = d.split(',')[1]; return path })
    let video: string | null = eVidSaved
    try { const v = resolveVideo(eVidUrl, eVidFile, p.slug, videos); if (v) video = v } catch (e: any) { return setMsg('❌ ' + e.message) }
    const eff = (q: P) => (q.salePrice && Number(q.salePrice) < Number(q.price) ? Number(q.salePrice) : Number(q.price))
    const next: P = {
      ...p, name, nameUr: String(ef.nameUr || '').trim() || name, categoryId: ef.categoryId, price: np, salePrice: ns, stock: nk,
      shortDescription: String(ef.shortDescription || '').trim(), description: String(ef.description || '').trim(),
      highlights: String(ef.highlights || '').split('\n').map((x) => x.trim()).filter(Boolean),
      botInfo: String(ef.botInfo || '').trim(),
      images: [...eKeep, ...newPaths],
    }
    if (video) next.video = video; else delete next.video
    if (!next.botInfo) delete next.botInfo
    const hn: P = {}
    if (ef.hGrade) hn.grade = ef.hGrade
    if (ef.hChecked) hn.checked = true
    if (String(ef.hFor || '').trim()) hn.forWho = String(ef.hFor).trim().slice(0, 160)
    if (String(ef.hNot || '').trim()) hn.notFor = String(ef.hNot).trim().slice(0, 160)
    if (String(ef.hTest || '').trim()) hn.tested = String(ef.hTest).trim().slice(0, 160)
    if (Object.keys(hn).length) next.honest = hn; else delete next.honest
    const urdu = String(ef.urduPoints || '').trim()
    if (urdu) next.urduPoints = urdu; else delete next.urduPoints
    next.drop = eff(next) === eff(p) ? (p.drop ?? null) : eff(next) < eff(p) ? { from: eff(p), at: new Date().toISOString() } : null
    try { const ob = await makeOgCard(next, eNew[0] || next.images[0]); images[`public/img/og-${p.slug}.jpg`] = await blobToB64(ob); next.og = `/img/og-${p.slug}.jpg` } catch { /* link preview picture is optional */ }
    if (!p.metaImage || next.images[0] !== p.images[0]) {
      try { const mp = `/img/${metaImageName(p.slug)}.jpg`; images['public' + mp] = await metaJpegB64(eKeep.length ? eKeep[0] : eNew[0]); next.metaImage = mp } catch { /* WhatsApp catalog picture is optional */ }
    }
    const ok = await commit((products || []).map((x) => (x.id === p.id ? next : x)), images, 'Product update ho gaya (1-2 minute mein site par). Qeemat kam ki ho to "Price Drop" mein bhi nazar aayega.', undefined, videos)
    if (ok) { await saveDs(p.id, dsEdit, !!ds[p.id]); setEditing(null) }
  }

  const inp = 'w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-base'
  const btn = 'rounded-full bg-brand-500 px-5 py-3 font-semibold text-white disabled:opacity-50'
  return (
    <div className="mx-auto max-w-xl space-y-5 p-4 pb-24">
      <h1 className="font-display text-2xl font-bold">Admin — Products</h1>
      {!products ? (
        <div className="space-y-3">
          <input className={inp} type="password" placeholder="Admin password" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className={btn} disabled={busy || !key} onClick={login}>Login</button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {(['products', 'orders', 'sales', 'customers', 'reviews', 'visitors', 'chats', 'teach', 'offers', 'categories', 'deals', 'price', 'leads', 'coach', 'offline', 'requests', 'address'] as const).map((t) => (
              <button key={t} onClick={() => go(t)} className={'rounded-full px-4 py-2 text-sm font-semibold capitalize ' + (tab === t ? 'bg-brand-500 text-white' : 'bg-black/5')}>{t === 'price' ? 'Price Advisor' : t === 'coach' ? '🩺 Business Coach' : t === 'offline' ? '📞 Offline Order' : t === 'requests' ? '↩️ Complaints' : t === 'address' ? '📍 Address' : t}{t === 'orders' && newOrders > 0 ? <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">{newOrders}</span> : null}</button>
            ))}
          </div>
          {tab === 'address' && <AddressTool inp={inp} btn={btn} setMsg={setMsg} />}
          {tab === 'requests' && <RequestsTab api={api} inp={inp} setMsg={setMsg} />}
          {tab === 'offline' && <OfflineOrder api={api} products={products || []} inp={inp} btn={btn} setMsg={setMsg} onCreated={loadOrders} />}
          {tab === 'coach' && <CoachTab api={api} products={products || []} edit={edit} setMsg={setMsg} inp={inp} btn={btn} />}
          {tab === 'leads' && <LeadsTab api={api} inp={inp} btn={btn} setMsg={setMsg} />}
          {tab === 'price' && <PriceAdvisor products={products || []} ds={ds} api={api} inp={inp} setMsg={setMsg} />}
          {tab === 'orders' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">Orders ({orders?.length ?? 0})</h2>
                <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} /> Sirf shak wale ({(orders || []).filter((o) => o.flags?.length).length})</label>
              </div>
              {!!orders?.length && <button className="w-full rounded-full bg-black/5 px-4 py-2 text-sm font-semibold" onClick={() => downloadOrders(orders)}>⬇️ Orders ki CSV file (backup / Excel)</button>}
              {(orders || []).some(isStale) && <p className="rounded-xl bg-amber-50 p-2 text-sm font-semibold text-amber-800">⏰ {(orders || []).filter(isStale).length} new order 24 ghante se confirm nahi hue. Call karein.</p>}
              {(orders || []).filter((o) => !onlyFlagged || o.flags?.length).map((o) => (
                <div key={o.id} className={'space-y-1 rounded-2xl border p-3 text-sm ' + (o.flags?.length ? 'border-red-300 bg-red-50/40' : 'border-black/10')}>
                  <div className="flex justify-between font-semibold"><span>{o.id}{(() => { const m = String(o.notes || '').match(/^\[([^\]]+)\]/); return m ? <span className={'ml-2 rounded-full px-2 py-0.5 text-xs font-bold ' + (m[1] === 'Chat bot' ? 'bg-purple-100 text-purple-800' : 'bg-sky-100 text-sky-800')}>{m[1] === 'Chat bot' ? '🤖 Chat bot' : m[1]}</span> : null })()}</span><span>Rs {o.total.toLocaleString()}</span></div>
                  <div className="text-black/50">{new Date(o.created_at).toLocaleString()}</div>
                  <div>{o.name} · <a className="text-brand-600" href={'tel:' + o.phone}>{o.phone}</a> · <a className="text-brand-600" href={wa(o.phone)}>WhatsApp</a></div>
                  <AddressBox order={o} api={api} inp={inp} setMsg={setMsg} onSaved={loadOrders} />
                  {(o.status === 'new' || o.status === 'confirmed') && (() => { const r = orderRisk(o); return <div className="text-xs font-semibold">{r.label}{r.why.length ? ': ' + r.why.join(' • ') : ''}{isStale(o) ? ' • ⏰ 24h+' : ''}</div> })()}
                  {o.flags?.length > 0 && <div className="flex flex-wrap gap-1">{o.flags.map((f: string) => <span key={f} className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">⚠ {f}</span>)}</div>}
                  {o.notes && <div className="text-black/60">Note: {o.notes}</div>}
                  <ul className="list-disc pl-5">{o.items.map((i: P, k: number) => <li key={k}>{i.name} × {i.qty}</li>)}</ul>
                  {(() => {
                    const lines = o.items.map((i: P) => ({ i, r: ds[i.productId] })).filter((x: P) => x.r)
                    if (!lines.length) return null
                    const mixed = lines.length !== o.items.length
                    const cod = mixed ? lines.reduce((n: number, { i }: P) => n + i.unitPrice * i.qty, 0) : o.total
                    const profit = lines.reduce((n: number, { i, r }: P) => n + (i.unitPrice - r.cost) * i.qty, 0)
                    const sup = lines[0].r; const text = supplierText(o, lines, cod); const sent = sentDs.includes(o.id)
                    return (
                      <div className="space-y-1.5 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs">
                        <div className="font-bold text-amber-800">📦 Dropship order · {sup.supplier || 'Supplier'} · aap ka munafa Rs {profit.toLocaleString()}</div>
                        {mixed && <div className="text-amber-700">Is order mein apne stock ka saman bhi hai. COD sirf dropship items ka likha gaya hai.</div>}
                        {sup.link && <div className="truncate">Product: <a className="text-brand-600 underline" href={sup.link} target="_blank" rel="noreferrer">{sup.link}</a></div>}
                        <div className="flex flex-wrap gap-2">
                          <button className="rounded-full bg-amber-500 px-3 py-1.5 font-semibold text-white" onClick={() => copyText(text)}>Supplier order copy</button>
                          {sup.phone && <a className="rounded-full bg-[#25D366] px-3 py-1.5 font-semibold text-white" target="_blank" rel="noreferrer" href={wa(sup.phone) + '?text=' + encodeURIComponent(text)}>Supplier ko WhatsApp</a>}
                        </div>
                        <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={sent} onChange={() => markSent(o.id)} /> Supplier ko bhej diya</label>
                      </div>
                    )
                  })()}
                  <select className={inp} value={o.status} disabled={busy} onChange={(e) => setStatus(o, e.target.value)}>
                    {['new', 'confirmed', 'packed', 'dispatched', 'delivered', 'cancelled'].map((x) => <option key={x}>{x}</option>)}
                  </select>
                  <input className={inp} placeholder="PostEx tracking number" defaultValue={o.tracking || ''} onBlur={(e) => e.target.value.trim() !== (o.tracking || '') && setStatus(o, o.status, e.target.value.trim())} />
                  <a className="block rounded-full bg-[#25D366] px-4 py-2.5 text-center font-semibold text-white" target="_blank" rel="noreferrer" href={wa(o.phone) + '?text=' + encodeURIComponent(msgFor(o))}>Customer ko WhatsApp bhejein</a>
                  <a className="block rounded-full border border-[#25D366] px-4 py-2.5 text-center font-semibold text-[#128c4a]" target="_blank" rel="noreferrer" href={waLinkFor(o.phone, orderConfirmText(o))}>📲 Poori confirmation (saman, address, website) bhejein</a>
                  <button className="w-full rounded-full bg-black/5 px-4 py-2 text-sm font-semibold text-red-700" disabled={busy} onClick={() => toggleBlock(o)}>{o.blocked ? 'Number unblock karein' : 'Is number ko block karein'}</button>
                </div>
              ))}
              {orders && !orders.length && <p className="text-black/50">Abhi koi order nahi.</p>}
            </section>
          )}
          {tab === 'sales' && (
            <section className="space-y-3">
              <h2 className="font-bold">Sales (cancelled orders ke baghair)</h2>
              {([['Aaj', 1], ['Pichle 7 din', 7], ['Pichle 30 din', 30]] as const).map(([l, d]) => (
                <div key={l} className="flex justify-between rounded-xl border border-black/10 p-3"><span>{l} · {since(d).length} orders</span><b>Rs {sum(since(d)).toLocaleString()}</b></div>
              ))}
              <div className="flex justify-between rounded-xl border border-black/10 p-3"><span>Kul · {live.length} orders</span><b>Rs {sum(live).toLocaleString()}</b></div>
              <h3 className="pt-2 font-semibold">Sab se zyada bikne wale</h3>
              {Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, q]) => <div key={n} className="flex justify-between text-sm"><span>{n}</span><span>{q} pcs</span></div>)}
            </section>
          )}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-black/[0.03] p-2">
            <span className="px-1 text-xs font-semibold text-black/60">Website:</span>
            <button className="rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white" onClick={shareSite}>Poori website share karein</button>
            <a className="rounded-full bg-[#1877f2] px-4 py-2 text-sm font-semibold text-white" target="_blank" rel="noreferrer" href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(location.origin)}>Facebook</a>
            <button className="rounded-full bg-black/10 px-4 py-2 text-sm font-semibold" onClick={copySite}>Link copy</button>
          </div>
          {tab === 'offers' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">WhatsApp offers ke numbers ({subs?.length ?? 0})</h2>
                <button className="rounded-full bg-black/5 px-4 py-2 text-sm font-semibold" disabled={!subs?.length} onClick={subsCsv}>CSV download</button>
              </div>
              <p className="text-xs text-black/60">Ye wo log hain jinhon ne site par khud number likh kar offers ki ijazat di. Neeche message likhein, phir har number ke saath "WhatsApp bhejein" dabayein, WhatsApp us message ke saath khulega aur aap Send dabayen. Ek din mein 20-30 se zyada logon ko na bhejein aur kisi ne STOP likha ho to usay yahan se hata dein, warna WhatsApp aap ka number block kar sakta hai.</p>
              <textarea className={inp} rows={5} value={offerMsg} onChange={(e) => setOfferMsg(e.target.value)} />
              {(subs || []).map((c) => (
                <div key={c.phone10} className="flex items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-sm">
                  <div><div className="font-semibold">{c.phone}</div><div className="text-xs text-black/50">{new Date(c.ts).toLocaleDateString()}</div></div>
                  <div className="flex gap-3">
                    <a className="font-semibold text-[#128c4a]" target="_blank" rel="noreferrer" href={`https://wa.me/${c.phone}?text=${encodeURIComponent(offerMsg)}`}>WhatsApp bhejein</a>
                    <button className="font-semibold text-red-600" disabled={busy} onClick={() => delSub(c)}>Hatayen</button>
                  </div>
                </div>
              ))}
              {subs && !subs.length && <p className="text-black/50">Abhi kisi ne number nahi diya.</p>}
            </section>
          )}
          {tab === 'teach' && (
            <section className="space-y-3">
              <h2 className="font-bold">AI ko sikhayein</h2>
              <p className="text-xs text-black/60">Yahan wo jawab likhein jo AI ko aap ke mutabiq dena chahiye (warranty, payment ke tareeqe, shehar ke hisaab se charges, offers wagaira). AI in jawabon ko sab se pehle istemal karti hai. Chats tab mein kisi ghalat jawab par "Sahi jawab likhein" dabane se sawal yahan khud aa jata hai.</p>
              <input className={inp} placeholder="Sawal (jaise: Warranty hai?)" value={noteQ} maxLength={200} onChange={(e) => setNoteQ(e.target.value)} />
              <textarea className={inp} rows={4} placeholder="Sahi jawab (jaise: Is par 7 din ki replacement warranty hai.)" value={noteA} maxLength={500} onChange={(e) => setNoteA(e.target.value)} />
              <button className={btn} disabled={busy || !noteQ.trim() || !noteA.trim()} onClick={addNote}>Save karein</button>
              <h3 className="pt-2 text-sm font-semibold">Ab tak sikhaye gaye jawab ({notes?.length ?? 0})</h3>
              {(notes || []).map((n) => (
                <div key={n.id} className="space-y-1 rounded-2xl border border-black/10 p-3 text-sm">
                  <div><b>Sawal:</b> {n.q}</div>
                  <div className="whitespace-pre-line text-black/70"><b>Jawab:</b> {n.a}</div>
                  <button className="text-sm font-semibold text-red-600" disabled={busy} onClick={() => delNote(n)}>Delete</button>
                </div>
              ))}
              {notes && !notes.length && <p className="text-black/50">Abhi koi jawab nahi sikhaya.</p>}
            </section>
          )}
          {tab === 'chats' && (
            <section className="space-y-3">
              <h2 className="font-bold">AI chat ke sawal ({chats?.length ?? 0})</h2>
              <p className="text-xs text-black/50">Yahan dekhein ke customers kya poochte hain aur AI ne kya jawab diya. Agar koi jawab ghalat ho to mujhe bata dein, main AI ki hidayat theek kar dunga.</p>
              {(chats || []).map((c, i) => (
                <div key={i} className={'space-y-1 rounded-2xl border p-3 text-sm ' + (String(c.q).startsWith('❓') ? 'border-amber-400 bg-amber-50' : 'border-black/10')}>
                  <div className="text-xs text-black/40">{new Date(c.ts).toLocaleString()}{String(c.q).startsWith('❓') && <b className="ml-2 text-amber-700">Bot jawab nahi de saka</b>}</div>
                  <div><b>Sawal:</b> {c.q}</div>
                  <div className="whitespace-pre-line text-black/70"><b>Jawab:</b> {c.a}</div>
                  <button className="text-sm font-semibold text-brand-600" onClick={() => { setNoteQ(String(c.q).replace(/^❓\s*/, '').replace(/^\[order chat[^\]]*\]\s*/, '')); setNoteA(''); go('teach') }}>Sahi jawab likhein (sab ke liye)</button>
                  {(() => { const m = String(c.q).match(/\[order chat:([^\]]+)\]/); const pr = m && (products || []).find((x) => x.slug === m[1]); return pr ? <button className="ml-4 text-sm font-semibold text-purple-700" onClick={() => { go('products'); edit(pr); setMsg('Is product ki "Chat bot ki maloomat" mein jawab jod dein.') }}>Is product ki maloomat mein jodein</button> : null })()}
                </div>
              ))}
              {chats && !chats.length && <p className="text-black/50">Abhi kisi ne chat nahi ki.</p>}
            </section>
          )}
          {tab === 'visitors' && stats && (
            <section className="space-y-4">
              <h2 className="font-bold">Visitors</h2>
              <div className="grid grid-cols-2 gap-2">
                {([['Aaj', stats.today], ['Pichle 7 din', stats.week], ['Pichle 30 din', stats.month]] as const).map(([l, d]) => (
                  <div key={l} className="rounded-2xl border border-black/10 p-3">
                    <div className="text-xs text-black/50">{l}</div>
                    <div className="text-2xl font-bold">{d.v}</div>
                    <div className="text-xs text-black/60">{d.u} alag visitors</div>
                  </div>
                ))}
                <div className="rounded-2xl border border-black/10 p-3">
                  <div className="text-xs text-black/50">Ab tak kul</div>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <div className="text-xs text-black/60">page views</div>
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Pichle 14 din (page views)</h3>
                <div className="flex h-32 items-end gap-1">
                  {stats.daily.map((d: P) => {
                    const max = Math.max(1, ...stats.daily.map((x: P) => x.v))
                    return (
                      <div key={d.day} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${d.day}: ${d.v} views, ${d.u} visitors`}>
                        <span className="text-[10px] text-black/60">{d.v}</span>
                        <div className="w-full rounded-t bg-brand-500" style={{ height: `${Math.max(4, (d.v / max) * 100)}%` }} />
                        <span className="text-[10px] text-black/40">{d.day.slice(8)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
              {([['Sab se zyada dekhe gaye pages', stats.pages], ['Log kahan se aaye', stats.refs], ['Shehar', stats.cities], ['Device', stats.devices]] as const).map(([title, rows]) => (
                <div key={title}>
                  <h3 className="mb-1 text-sm font-semibold">{title} (30 din)</h3>
                  {rows.length === 0 && <p className="text-sm text-black/50">Abhi data nahi.</p>}
                  {rows.map((r: P) => (
                    <div key={r.name} className="flex justify-between border-b border-black/5 py-1 text-sm"><span className="truncate pr-3">{r.name}</span><b>{r.v}</b></div>
                  ))}
                </div>
              ))}
              <p className="text-xs text-black/50">Aap ke apne phone ya browser ki visits (jis se admin mein login kiya) ginti mein nahi aati. Bots bhi nahi gine jate. Din Pakistan ke waqt ke mutabiq hai.</p>
            </section>
          )}
          {tab === 'customers' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">Customers ({customers?.length ?? 0})</h2>
                <button className="rounded-full bg-black/5 px-4 py-2 text-sm font-semibold" disabled={!customers?.length} onClick={downloadCsv}>CSV download</button>
              </div>
              <input className={inp} placeholder="Naam, phone ya shehar se dhoondhein" value={q} onChange={(e) => setQ(e.target.value)} />
              {(customers || []).filter((c) => (c.name + ' ' + c.phone + ' ' + c.city).toLowerCase().includes(q.toLowerCase())).map((c) => (
                <div key={c.phone} className="space-y-1 rounded-2xl border border-black/10 p-3 text-sm">
                  <div className="flex justify-between font-semibold"><span>{c.name}</span><span>Rs {Number(c.spent).toLocaleString()}</span></div>
                  <div><a className="text-brand-600" href={'tel:' + c.phone}>{c.phone}</a> · <a className="text-brand-600" href={wa(c.phone)}>WhatsApp</a></div>
                  <div className="text-black/70">{c.address}, {c.city}</div>
                  <div className="text-black/50">{c.orders} order{c.orders > 1 ? 's' : ''} · aakhri: {new Date(c.last_order).toLocaleDateString()}</div>
                </div>
              ))}
              {customers && !customers.length && <p className="text-black/50">Abhi koi customer nahi. Pehla order aate hi yahan save ho jayega.</p>}
            </section>
          )}
          {tab === 'reviews' && (
            <section className="space-y-3">
              <h2 className="font-bold">Reviews ({reviews?.length ?? 0})</h2>
              {(reviews || []).map((r) => (
                <div key={r.id} className="space-y-1 rounded-2xl border border-black/10 p-3 text-sm">
                  <div className="flex justify-between font-semibold"><span>{r.name} · {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span><span className={r.status === 'pending' ? 'text-amber-600' : 'text-green-600'}>{r.status === 'pending' ? 'Pending' : 'Live'}</span></div>
                  <div className="text-black/50">{(products || []).find((p) => p.id === r.product_id)?.name || r.product_id} · {new Date(r.created_at).toLocaleDateString()}</div>
                  <p className="whitespace-pre-line">{r.comment}</p>
                  <div className="flex gap-4 pt-1">
                    {r.status === 'pending'
                      ? <button className="font-semibold text-green-700" disabled={busy} onClick={() => reviewStatus(r, 'approved')}>Approve</button>
                      : <button className="font-semibold text-black/60" disabled={busy} onClick={() => reviewStatus(r, 'pending')}>Hide</button>}
                    <button className="font-semibold text-red-600" disabled={busy} onClick={() => reviewDelete(r)}>Delete</button>
                  </div>
                </div>
              ))}
              {reviews && !reviews.length && <p className="text-black/50">Abhi koi review nahi.</p>}
            </section>
          )}
          {tab === 'deals' && (
            <section className="space-y-4">
              <div className="space-y-3 rounded-2xl border border-black/10 p-4">
                <h2 className="font-bold">🎁 Zyada lo, kam do</h2>
                <p className="text-xs text-black/60">Ek hi product ki zyada tadad lene par khud discount lagta hai (cart aur product page par dikhta hai). Ye us waqt ki current qeemat (sale/flash) par lagta hai, is liye apna munafa dekh kar percent rakhein.</p>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={dOn} onChange={(e) => setDOn(e.target.checked)} /> Chalu karein</label>
                {dTiers.map((t, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                    <input className={inp} inputMode="numeric" placeholder="Kitne lo (jaise 2)" value={t.qty} onChange={(e) => setDTiers(dTiers.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
                    <input className={inp} inputMode="numeric" placeholder="% off (jaise 5)" value={t.percent} onChange={(e) => setDTiers(dTiers.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)))} />
                    <button type="button" className="px-2 text-2xl leading-none text-black/40" aria-label="Line hatayen" onClick={() => setDTiers(dTiers.filter((_, j) => j !== i))}>×</button>
                  </div>
                ))}
                {dTiers.length < 5 && <button type="button" className="text-sm font-semibold text-brand-600" onClick={() => setDTiers([...dTiers, { qty: '', percent: '' }])}>+ Aur line</button>}
                <button className={btn + ' w-full'} disabled={busy || !deals} onClick={saveTiers}>Save karein</button>
              </div>

              <div className="space-y-3 rounded-2xl border border-black/10 p-4">
                <h2 className="font-bold">🎁 Naya combo deal</h2>
                <input className={inp} placeholder="Combo ka naam (jaise Earbuds + Neckband Deal)" value={cbTitle} onChange={(e) => setCbTitle(e.target.value)} />
                <input className={inp} dir="rtl" placeholder="Urdu naam (optional)" value={cbUr} onChange={(e) => setCbUr(e.target.value)} />
                <div className="text-sm font-semibold">Products chunein (2 se 4)</div>
                <div className="max-h-56 space-y-1 overflow-auto rounded-xl border border-black/10 p-2">
                  {(products || []).filter((x) => !x.hidden && x.stock > 0).map((x) => (
                    <label key={x.id} className="flex items-center gap-2 rounded-lg px-1 py-1 text-sm">
                      <input type="checkbox" checked={cbSel.includes(x.id)} disabled={!cbSel.includes(x.id) && cbSel.length >= 4} onChange={(e) => setCbSel(e.target.checked ? [...cbSel, x.id] : cbSel.filter((id) => id !== x.id))} />
                      <img src={x.images[0]} alt="" className="h-8 w-8 rounded object-cover" />
                      <span className="min-w-0 flex-1 truncate">{x.name}</span>
                      <span className="shrink-0 text-xs text-black/50">Rs {curPrice(x)}</span>
                    </label>
                  ))}
                </div>
                {cbSel.length > 0 && <p className="text-sm">Alag alag khareedne par: <b>Rs {comboRegular(cbSel)}</b>{cbSel.length > 1 && <> · tajweez: Rs {Math.round((comboRegular(cbSel) * 0.9) / 10) * 10} (10% bachat)</>}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <input className={inp} inputMode="numeric" placeholder="Combo qeemat (Rs)" value={cbPrice} onChange={(e) => setCbPrice(e.target.value)} />
                  <input className={inp} inputMode="numeric" placeholder="Kitne ghante? (khali = hamesha)" value={cbHours} onChange={(e) => setCbHours(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                  <button type="button" className={'rounded-xl border px-3 py-2 ' + (cbLook === 'clean' ? 'border-brand-500 bg-orange-50 text-brand-600' : 'border-black/10 text-black/60')} onClick={() => setCbLook('clean')}>Clean (safed, premium)</button>
                  <button type="button" className={'rounded-xl border px-3 py-2 ' + (cbLook === 'red' ? 'border-brand-500 bg-orange-50 text-brand-600' : 'border-black/10 text-black/60')} onClick={() => setCbLook('red')}>Red deal poster</button>
                </div>
                <button className={btn + ' w-full'} disabled={busy || !deals} onClick={addCombo}>Combo banayen</button>
              </div>

              <div className="space-y-2">
                <h2 className="font-bold">Mojooda combos ({deals?.combos?.length ?? 0})</h2>
                {(deals?.combos || []).map((c: P) => (
                  <div key={c.id} className="space-y-1 rounded-xl border border-black/10 p-3 text-sm">
                    <div className="font-semibold">{c.title}</div>
                    <div className="text-black/60">{c.productIds.map((id: string) => (products || []).find((x) => x.id === id)?.name || '(hata hua product)').join(' + ')}</div>
                    <div>Combo Rs {c.price} <span className="text-black/40">(alag alag Rs {comboRegular(c.productIds)})</span></div>
                    <div className="text-xs text-black/60">{comboLive(c)}{c.endsAt ? ` · khatam: ${new Date(c.endsAt).toLocaleString()}` : ''}</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                      <button className="font-semibold text-[#128c4a]" disabled={busy} onClick={() => shareCombo(c)}>Share / Status</button>
                      <button className="font-semibold text-green-700" onClick={() => copyCombo(c)}>Link copy</button>
                      <button className="font-semibold text-black/60" disabled={busy} onClick={() => refreshPhoto(c)}>Photo dobara</button>
                      <button className="font-semibold text-purple-700" disabled={busy} onClick={() => refreshPhoto(c, undefined, c.look === 'clean' ? 'red' : 'clean')}>Style: {c.look === 'clean' ? 'Clean' : 'Red'} → {c.look === 'clean' ? 'Red' : 'Clean'}</button>
                      <button className="font-semibold text-brand-600" disabled={busy} onClick={() => priceCombo(c)}>Qeemat</button>
                      <button className="font-semibold text-black/60" disabled={busy} onClick={() => toggleCombo(c)}>{c.active ? 'Pause' : 'Chalu karein'}</button>
                      <button className="font-semibold text-red-600" disabled={busy} onClick={() => delCombo(c)}>Delete</button>
                    </div>
                  </div>
                ))}
                {deals && !deals.combos?.length && <p className="text-black/50">Abhi koi combo nahi.</p>}
              </div>
            </section>
          )}
          {tab === 'categories' && (
            <section className="space-y-3">
              <h2 className="font-bold">Categories ({cats.length})</h2>
              <div className="space-y-2 rounded-2xl border border-black/10 p-3">
                <h3 className="text-sm font-semibold">Nayi category banayein</h3>
                <input className={inp} placeholder="Category ka naam (jaise: Home Appliances)" value={cName} maxLength={60} onChange={(e) => setCName(e.target.value)} />
                <input className={inp} placeholder="Urdu naam (optional)" value={cUr} maxLength={60} onChange={(e) => setCUr(e.target.value)} />
                <div className="flex items-center gap-3 text-sm">
                  <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; setCImg(f ? await shrink(f) : '') }} />
                  {cImg && <img src={cImg} alt="" className="h-14 w-14 rounded-lg object-cover" />}
                </div>
                <p className="text-xs text-black/50">Photo optional hai. Na dein to ek aam tasveer lagti hai.</p>
                <button className={btn} disabled={busy || !cName.trim()} onClick={addCategory}>Category banayein</button>
              </div>
              {cats.map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-black/10 p-2">
                  <img src={c.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-semibold">{c.name}</div>
                    <div className="text-black/50">{(products || []).filter((p) => p.categoryId === c.id).length} products</div>
                  </div>
                  <button className="text-sm font-semibold text-brand-600" disabled={busy} onClick={() => renameCategory(c)}>Naam</button>
                  <button className="text-sm font-semibold text-red-600" disabled={busy} onClick={() => delCategory(c)}>Delete</button>
                </div>
              ))}
              <p className="text-xs text-black/50">Product ki category badalne ke liye Products tab mein us product ke neeche wala dropdown istemal karein. Nayi category site par 1-2 minute baad nazar aati hai.</p>
            </section>
          )}
          {tab === 'products' && (<>
          <section className="space-y-2 rounded-2xl border border-black/10 p-4">
            <h2 className="font-bold">📅 Website par Islami date</h2>
            <p className="text-lg font-bold" dir="rtl">{hOff !== null ? hijriText(new Date(), hOff) : '…'}</p>
            <p className="text-xs text-black/60">Pakistan mein chand ke hisaab se aksar Islami date Saudi se 1 din peeche hoti hai. Agar aaj ki date aap ke Pakistan ke calendar se alag ho to neeche ke button se 1 din aage ya peeche karein.</p>
            <div className="flex items-center gap-2">
              <button className="rounded-full bg-black/5 px-4 py-2 font-semibold disabled:opacity-40" disabled={hOff === null || hOff <= -2} onClick={() => setHijri((hOff ?? 0) - 1)}>− 1 din peeche</button>
              <span className="text-sm text-black/60">({hOff !== null && hOff > 0 ? '+' : ''}{hOff ?? '…'})</span>
              <button className="rounded-full bg-black/5 px-4 py-2 font-semibold disabled:opacity-40" disabled={hOff === null || hOff >= 2} onClick={() => setHijri((hOff ?? 0) + 1)}>+ 1 din aage</button>
            </div>
          </section>
          <section className="space-y-3 rounded-2xl border border-black/10 p-4">
            <h2 className="font-bold">Naya product</h2>
            <input type="file" accept="image/*" multiple onChange={(e) => pick(e.target.files)} />
            <div className="flex gap-2">{imgs.map((d, i) => <img key={i} src={d} alt="" className="h-20 w-20 rounded-lg object-cover" />)}</div>
            <select className={inp} value={cat} onChange={(e) => setCat(e.target.value)}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input className={inp} inputMode="numeric" placeholder="Qeemat" value={price} onChange={(e) => setPrice(e.target.value)} />
              <input className={inp} inputMode="numeric" placeholder="Sale (optional)" value={sale} onChange={(e) => setSale(e.target.value)} />
              <input className={inp} inputMode="numeric" placeholder="Stock" value={stock} onChange={(e) => setStock(e.target.value)} />
            </div>
            <DropshipFields v={dsNew} set={setDsNew} onPrice={(n) => setPrice(String(n))} inp={inp} />
            <input className={inp} placeholder="Naam (pehle naam likhein, phir AI se likhwayen)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <textarea className={inp} rows={2} placeholder="Jo aap is product ke baare mein jante hain (optional): colour, size, battery, kya kya saath aata hai…" value={details} onChange={(e) => setDetails(e.target.value)} />
            <button className={btn} disabled={busy || (!f.name.trim() && !imgs.length)} onClick={generate}>✨ AI se Urdu naam aur lamba description likhwayen</button>
            <input className={inp} placeholder="Urdu naam (khali chhor sakte hain)" value={f.nameUr} onChange={(e) => setF({ ...f, nameUr: e.target.value })} />
            <input className={inp} placeholder="Chhoti description" value={f.shortDescription} onChange={(e) => setF({ ...f, shortDescription: e.target.value })} />
            <textarea className={inp} rows={4} placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <textarea className={inp} rows={4} placeholder="Features (har line mein ek)" value={f.highlights} onChange={(e) => setF({ ...f, highlights: e.target.value })} />
            <BotInfoField value={f.botInfo} setValue={(v) => setF({ ...f, botInfo: v })} name={f.name} api={api} setMsg={setMsg} inp={inp} />
            <VideoField url={vidUrl} setUrl={setVidUrl} file={vidFile} setFile={setVidFile} onError={setMsg} inp={inp} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={feat} onChange={(e) => setFeat(e.target.checked)} /> Home page par Featured mein dikhayen</label>
            <button className={btn} disabled={busy} onClick={publish}>Publish</button>
          </section>
          <section className="space-y-2">
            <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm">
              <h2 className="font-bold">🤝 Honest Card: sab products par ek saath status</h2>
              <p className="text-xs text-black/60">Product page par "Hamari saaf raye" dikhta hai (quality, kis ke liye, kis ke liye nahi, hamara test). Yahan se sab products par quality aur "dispatch se pehle check" ka nishan ek saath lagayen. Har product ki alag lines Edit mein likhein.</p>
              <div className="grid grid-cols-2 gap-2">
                <select className={inp} value={hb.grade} onChange={(e) => setHb({ ...hb, grade: e.target.value as HonestBulk['grade'] })}>
                  <option value="keep">Quality: mat badlein</option>
                  {Object.entries(HONEST_GRADES).map(([k, v]) => <option key={k} value={k}>Quality: {v.label}</option>)}
                  <option value="clear">Quality: hatayen</option>
                </select>
                <select className={inp} value={hb.checked} onChange={(e) => setHb({ ...hb, checked: e.target.value as HonestBulk['checked'] })}>
                  <option value="keep">Check nishan: mat badlein</option>
                  <option value="yes">Check ✅ lagayen</option>
                  <option value="no">Check nishan hatayen</option>
                </select>
              </div>
              <select className={inp} value={hb.scope} onChange={(e) => setHb({ ...hb, scope: e.target.value as HonestBulk['scope'] })}>
                <option value="missing">Sirf un products par jin par abhi status nahi laga</option>
                <option value="all">Sab products par (purana status badal jaye ga)</option>
              </select>
              <button className={btn + ' w-full'} disabled={busy} onClick={bulkHonest}>Status lagayen</button>
              <p className="text-xs text-amber-700">"Check ✅" tabhi lagayen jab aap sach mein har piece dispatch se pehle chalate hon. Customer is par bharosa karta hai.</p>
            </div>
            <h2 className="font-bold">Maujooda products ({products.length})</h2>
            <div className="flex items-center justify-between gap-2 text-sm">
              <label className="flex items-center gap-2">Tarteeb:
                <select className="rounded-lg border border-black/15 bg-white px-2 py-1" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'new' | 'views')}>
                  <option value="new">Naye pehle</option><option value="views">Zyada dekhe gaye (30 din)</option>
                </select>
              </label>
              <button className="font-semibold text-sky-700" onClick={loadViews}>🔄 Views</button>
            </div>
            {views && (() => {
              const top = products.map((x) => ({ n: x.name, m: views[x.slug]?.m || 0 })).filter((x) => x.m > 0).sort((a, b) => b.m - a.m).slice(0, 3)
              return top.length ? <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">🔥 Pichle 30 din mein sab se zyada dekhe gaye: {top.map((x) => `${x.n.trim()} (${x.m})`).join(' · ')}</p> : null
            })()}
            {(sortBy === 'views' ? [...products].sort((a, b) => (views?.[b.slug]?.m || 0) - (views?.[a.slug]?.m || 0) || (views?.[b.slug]?.v || 0) - (views?.[a.slug]?.v || 0)) : products).map((p) => (
              <div key={p.id} className={'flex items-center gap-3 rounded-xl border border-black/10 p-2 ' + (p.hidden ? 'opacity-50' : '')}>
                <img src={p.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <div className="min-w-0 flex-1 text-sm"><div className="truncate font-semibold">{p.name}</div><div>Rs {curPrice(p)} · stock {p.stock}{p.featured ? ' · ★' : ''}{flashOn(p) ? ' · ⚡' : ''}{p.hidden ? ' · HIDDEN' : ''}</div>
                  <div className={'text-xs font-semibold ' + (p.honest?.grade || p.honest?.checked ? 'text-emerald-700' : 'text-amber-700')}>{p.honest?.grade || p.honest?.checked ? `🤝 ${p.honest?.grade ? HONEST_GRADES[p.honest.grade as keyof typeof HONEST_GRADES].label : 'Quality nahi likhi'}${p.honest?.checked ? ' · Tested ✅' : ''}` : '🤝 Honest Card nahi laga'}</div>
                  {views && (() => { const v = views[p.slug]; return v ? <div className="text-xs font-semibold text-sky-700">👁 Aaj {v.t} · 7 din {v.w} · 30 din {v.m} · Total {v.v}</div> : <div className="text-xs text-black/40">👁 Abhi tak koi view nahi</div> })()}
                  {ds[p.id] && <div className="text-xs font-semibold text-amber-700">📦 {ds[p.id].supplier || 'Dropship'} · munafa Rs {(curPrice(p) - ds[p.id].cost).toLocaleString()}</div>}
                  <select className="mt-1 max-w-full rounded-lg border border-black/15 bg-white px-1.5 py-0.5 text-xs" value={p.categoryId} disabled={busy} onChange={(e) => setCategory(p, e.target.value)}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="flex max-w-[48%] flex-wrap justify-end gap-x-3 gap-y-1">
                <button className="text-sm font-semibold text-green-700" onClick={() => openShare(p)}>Share</button>
                <button className="text-sm font-semibold text-[#128c4a]" onClick={() => copyReply(p)}>Reply copy</button>
                <button className="text-sm font-semibold text-[#128c4a]" onClick={() => copyUrdu(p)}>📋 اردو میسج</button>
                <button className="text-sm font-semibold text-fuchsia-600" disabled={busy} onClick={() => flash(p)}>{flashOn(p) ? 'Flash band' : '⚡ Flash'}</button>
                <button className="text-sm font-semibold text-brand-600" disabled={busy} onClick={() => edit(p)}>Edit</button>
                <button className="text-sm font-semibold text-black/60" disabled={busy} onClick={() => toggleHide(p)}>{p.hidden ? 'Show' : 'Hide'}</button>
                <button className="text-sm font-semibold text-amber-600" disabled={busy} onClick={() => toggleFeatured(p)}>{p.featured ? 'Unfeature' : 'Feature'}</button>
                <button className="text-sm font-semibold text-red-600" disabled={busy} onClick={() => del(p)}>Delete</button>
                </div>
              </div>
            ))}
          </section>
          </>)}
        </>
      )}
      {editing && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-3 sm:items-center">
          <div className="max-h-[94vh] w-full max-w-md space-y-3 overflow-auto rounded-3xl bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="truncate font-bold">Edit: {editing.name}</h3>
              <button className="text-3xl leading-none text-black/50" onClick={() => setEditing(null)} aria-label="Band karein">×</button>
            </div>
            <input className={inp} placeholder="Naam" value={ef.name} onChange={(e) => setEf({ ...ef, name: e.target.value })} />
            <input className={inp} placeholder="Urdu naam" dir="rtl" value={ef.nameUr} onChange={(e) => setEf({ ...ef, nameUr: e.target.value })} />
            <select className={inp} value={ef.categoryId} onChange={(e) => setEf({ ...ef, categoryId: e.target.value })}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input className={inp} inputMode="numeric" placeholder="Qeemat" value={ef.price} onChange={(e) => setEf({ ...ef, price: e.target.value })} />
              <input className={inp} inputMode="numeric" placeholder="Sale" value={ef.sale} onChange={(e) => setEf({ ...ef, sale: e.target.value })} />
              <input className={inp} inputMode="numeric" placeholder="Stock" value={ef.stock} onChange={(e) => setEf({ ...ef, stock: e.target.value })} />
            </div>
            <DropshipFields v={dsEdit} set={setDsEdit} onPrice={(n) => setEf((x: P) => ({ ...x, price: String(n) }))} inp={inp} />
            <textarea className={inp} rows={2} placeholder="AI ke liye details (optional): colour, size, battery…" value={eDetails} onChange={(e) => setEDetails(e.target.value)} />
            <button className={btn + ' w-full'} disabled={busy} onClick={aiEdit}>✨ AI se Urdu naam aur description dobara likhwayen</button>
            <input className={inp} placeholder="Chhoti description" value={ef.shortDescription} onChange={(e) => setEf({ ...ef, shortDescription: e.target.value })} />
            <textarea className={inp} rows={9} placeholder="Description" value={ef.description} onChange={(e) => setEf({ ...ef, description: e.target.value })} />
            <textarea className={inp} rows={4} dir="rtl" placeholder="اردو میسج کی خوبیاں (ہر لائن میں ایک)" value={ef.urduPoints || ''} onChange={(e) => setEf({ ...ef, urduPoints: e.target.value })} />
            <textarea className={inp} rows={5} placeholder="Features (har line mein ek)" value={ef.highlights} onChange={(e) => setEf({ ...ef, highlights: e.target.value })} />
            <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
              <div className="text-sm font-semibold">🤝 Honest Card (customer ko saaf raye)</div>
              <select className={inp} value={ef.hGrade || ''} onChange={(e) => setEf({ ...ef, hGrade: e.target.value })}>
                <option value="">Quality chunein (optional)</option>
                {Object.entries(HONEST_GRADES).map(([k, v]) => <option key={k} value={k}>{v.label}: {v.line}</option>)}
              </select>
              <input className={inp} maxLength={160} placeholder="Kis ke liye theek hai (jaise: calls aur gaanon ke liye)" value={ef.hFor || ''} onChange={(e) => setEf({ ...ef, hFor: e.target.value })} />
              <input className={inp} maxLength={160} placeholder="Kis ke liye nahi (jaise: gaming ya studio quality ke liye nahi)" value={ef.hNot || ''} onChange={(e) => setEf({ ...ef, hNot: e.target.value })} />
              <input className={inp} maxLength={160} placeholder="Hamara test (jaise: awaaz saaf, battery 4-5 ghante)" value={ef.hTest || ''} onChange={(e) => setEf({ ...ef, hTest: e.target.value })} />
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={!!ef.hChecked} onChange={(e) => setEf({ ...ef, hChecked: e.target.checked })} /> Dispatch se pehle har piece chala kar check karta/karti hoon ✅ (sirf sach ho to lagayen)</label>
            </div>
            <BotInfoField value={ef.botInfo || ''} setValue={(v) => setEf({ ...ef, botInfo: v })} name={String(ef.name || '')} api={api} setMsg={setMsg} inp={inp} />
            <div className="space-y-2 rounded-xl border border-black/10 p-3">
              <div className="text-sm font-semibold">Photos</div>
              <div className="flex flex-wrap gap-2">
                {eKeep.map((src) => (
                  <div key={src} className="relative">
                    <img src={src} alt="" className="h-16 w-16 rounded-lg object-cover" />
                    <button type="button" aria-label="Photo hatayen" className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-sm leading-none text-white" onClick={() => setEKeep(eKeep.filter((x) => x !== src))}>×</button>
                  </div>
                ))}
                {eNew.map((src, i) => (
                  <div key={i} className="relative">
                    <img src={src} alt="" className="h-16 w-16 rounded-lg object-cover ring-2 ring-green-500" />
                    <button type="button" aria-label="Photo hatayen" className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-sm leading-none text-white" onClick={() => setENew(eNew.filter((_, j) => j !== i))}>×</button>
                  </div>
                ))}
              </div>
              <input type="file" accept="image/*" multiple onChange={(e) => { pickMore(e.target.files); e.target.value = '' }} />
              <p className="text-xs text-black/50">Pehli photo product ki main photo hoti hai. Zyada se zyada 6 photos.</p>
            </div>
            <VideoField url={eVidUrl} setUrl={setEVidUrl} file={eVidFile} setFile={setEVidFile} saved={eVidSaved} onRemoveSaved={() => setEVidSaved(null)} onError={setMsg} inp={inp} />
            <div className="grid grid-cols-2 gap-2">
              <button className="rounded-full bg-black/5 px-4 py-3 font-semibold" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
              <button className={btn} disabled={busy} onClick={saveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {shareFor && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={() => setShareFor(null)}>
          <div className="max-h-[92vh] w-full max-w-md space-y-3 overflow-auto rounded-3xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="truncate font-bold">Share: {shareFor.name}</h3>
              <button className="text-3xl leading-none text-black/50" onClick={() => setShareFor(null)} aria-label="Band karein">×</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['story', 'square'] as const).map((f) => (
                <button key={f} onClick={() => setFmt(f)} className={'rounded-xl px-3 py-2 text-sm font-semibold ' + (fmt === f ? 'bg-brand-500 text-white' : 'bg-black/5')}>
                  {f === 'story' ? 'WhatsApp Status (9:16)' : 'Facebook Post (1:1)'}
                </button>
              ))}
            </div>
            {shareImg ? <img src={shareImg} alt="Share preview" className="mx-auto max-h-[42vh] rounded-xl border border-black/10" /> : <p className="py-10 text-center text-sm text-black/50">Image ban rahi hai…</p>}
            <textarea className={inp} rows={7} value={caption} onChange={(e) => setCaption(e.target.value)} />
            <button className={btn + ' w-full'} disabled={!shareBlob} onClick={doShare}>Share karein (WhatsApp Status / Facebook)</button>
            <div className="grid grid-cols-2 gap-2">
              <button className="rounded-full bg-black/5 px-4 py-3 text-sm font-semibold" disabled={!shareImg} onClick={downloadShare}>Image download</button>
              <button className="rounded-full bg-black/5 px-4 py-3 text-sm font-semibold" onClick={copyCaption}>Caption copy</button>
            </div>
            <button className="w-full rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white" onClick={shareLink}>Link share karein (tap karne par product khule)</button>
            <a className="block rounded-full bg-[#128c7e] px-4 py-3 text-center text-sm font-semibold text-white" target="_blank" rel="noreferrer" href={'https://wa.me/?text=' + encodeURIComponent(shortText() + '\n' + shareUrl())}>WhatsApp par link bhejein</a>
            <a className="block rounded-full bg-[#1877f2] px-4 py-3 text-center text-sm font-semibold text-white" target="_blank" rel="noreferrer" href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(location.origin + '/product/' + shareFor.slug)}>Facebook par product ka link share karein</a>
            <p className="text-xs text-black/50"><b>Link share</b> mein product ki tasveer aur naam ke saath ek card banta hai, jise dabane par seedha product ka page khulta hai. <b>Share karein</b> (tasveer wala) mein tasveer jati hai aur link caption mein hota hai. Share dabane par phone ki share list khulti hai. WhatsApp chunein aur "My status" (status ke liye) ya kisi chat ko bhejein. Facebook app bhi list mein aati hai.</p>
          </div>
        </div>
      )}
      {msg && <p className="fixed inset-x-4 bottom-4 z-50 rounded-xl bg-ink p-3 text-center text-sm text-white">{msg}</p>}
    </div>
  )
}
