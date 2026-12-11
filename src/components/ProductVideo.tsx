import { useState } from 'react'
import { Play } from 'lucide-react'

function ytId(u: string) {
  const m = u.match(/[?&]v=([A-Za-z0-9_-]{11})/) || u.match(/youtu\.be\/([A-Za-z0-9_-]{11})/)
  return m ? m[1] : ''
}

/** Product video: YouTube (loads only after a tap, so the page stays fast) or a small uploaded mp4/webm. */
export function ProductVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const [play, setPlay] = useState(false)
  const id = ytId(src)
  const box = 'relative aspect-video w-full overflow-hidden rounded-2xl bg-black'
  if (id) {
    return (
      <div className={box}>
        {play ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={`${title} video`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" onClick={() => setPlay(true)} aria-label={`${title} video chalayen`} className="group absolute inset-0 h-full w-full">
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-0 grid place-items-center bg-black/20 transition group-hover:bg-black/30">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-500 text-white shadow-lg"><Play className="h-6 w-6 translate-x-0.5 fill-white" /></span>
            </span>
          </button>
        )}
      </div>
    )
  }
  return (
    <div className={box}>
      <video className="h-full w-full" controls playsInline preload="metadata" poster={poster} aria-label={`${title} video`}>
        <source src={src} type={src.endsWith('.webm') ? 'video/webm' : 'video/mp4'} />
      </video>
    </div>
  )
}
