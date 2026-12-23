'use client'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { useLocale } from 'next-intl'
import type { Photo } from '@/lib/gallery'

const Lightbox = dynamic(() => import('./PhotoLightbox'), { ssr: false })

export interface Work { photo: Photo; area: string; caption: string; all: Photo[] }      // all: every photo of its section

// Selected works. A click opens the photo in the viewer, among all the photos of its section.
export default function Works({ works, want }: { works: Work[]; want: string }) {
  const ua = useLocale() === 'ua'
  const [open, setOpen] = useState<{ photos: Photo[]; at: number } | null>(null)
  return (
    <>
      <div className="works__wall">
        {works.map(({ photo: p, area, caption, all }) => (
          <figure key={p.id} className={`hung hung--${area}`}>
            <button type="button" onClick={() => setOpen({ photos: all, at: all.findIndex(x => x.id === p.id) })}>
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
      {open && <Lightbox {...open} ua={ua} want={want} onClose={() => setOpen(null)} />}
    </>
  )
}
