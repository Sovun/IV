'use client'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { useLocale } from 'next-intl'
import type { Photo } from '@/lib/gallery'

const Lightbox = dynamic(() => import('./PhotoLightbox'), { ssr: false })

export interface Work { photo: Photo; area: string; caption: string }

// Selected works. A click opens the photo in the viewer, where it can be asked for.
export default function Works({ works, want }: { works: Work[]; want: string }) {
  const ua = useLocale() === 'ua'
  const [at, setAt] = useState(-1)
  return (
    <>
      <div className="works__wall">
        {works.map(({ photo: p, area, caption }, i) => (
          <figure key={p.id} className={`hung hung--${area}`}>
            <button type="button" onClick={() => setAt(i)}>
              <span className="hung__frame" style={{ aspectRatio: `${p.width} / ${p.height}`, backgroundColor: p.color }}>
                <span className="hung__photo">
                  <Image src={p.src} alt={p.alt?.[ua ? 1 : 0] ?? ''} fill sizes={p.width > p.height ? '(min-width: 900px) 58vw, 94vw' : '(min-width: 900px) 32vw, 46vw'} />
                </span>
              </span>
              <span className="hung__caption">{caption}</span>
            </button>
          </figure>
        ))}
      </div>
      {at >= 0 && <Lightbox photos={works.map(w => w.photo)} at={at} ua={ua} want={want} onClose={() => setAt(-1)} />}
    </>
  )
}
