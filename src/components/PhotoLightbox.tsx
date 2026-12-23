'use client'
import { useMemo, useState } from 'react'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'
import type { Photo } from '@/lib/gallery'
import { setWish } from '@/lib/wish'
import { scrollToTarget } from '@/motion/Motion'

const url = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`
const LABELS = { Previous: 'Попереднє фото', Next: 'Наступне фото', Close: 'Закрити', Lightbox: 'Перегляд фото', 'Photo gallery': 'Галерея', '{index} of {total}': '{index} з {total}' }

export default function PhotoLightbox({ photos, at, ua, want, onClose }: { photos: Photo[]; at: number; ua: boolean; want: string; onClose: () => void }) {
  const [now, setNow] = useState(at)
  // one list for as long as the viewer is open: a new one would send it back to the first photo
  const slides = useMemo(() => photos.map(p => ({
    src: url(p.src, 1920), alt: p.alt?.[ua ? 1 : 0], width: p.width, height: p.height,
    srcSet: [828, 1200, 1920].map(w => ({ src: url(p.src, w), width: w, height: Math.round((w * p.height) / p.width) })),
  })), [photos, ua])
  const choose = () => {
    setWish(photos[now])
    onClose()
    setTimeout(() => scrollToTarget('#contact'), 320)     // after the viewer gives the page its scroll back
  }
  return (
    <Lightbox
      open index={at} close={onClose}
      on={{ view: ({ index }) => setNow(index) }}
      labels={ua ? LABELS : undefined}
      controller={{ closeOnBackdropClick: true, closeOnPullDown: true }}
      animation={{ fade: 260, swipe: 380 }}
      className="viewer"
      styles={{ container: { backgroundColor: '#141613' } }}
      render={{
        controls: () => (
          <div className="viewer__bar">
            <p>{photos[now].alt?.[ua ? 1 : 0]} <span>{now + 1} / {photos.length}</span></p>
            <button type="button" className="btn btn--light" onClick={choose}>
              <span className="btn__face">{want}</span><span className="btn__face" aria-hidden="true">{want}</span>
            </button>
          </div>
        ),
      }}
      slides={slides}
    />
  )
}
