'use client'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { Photo } from '@/lib/gallery'

const Lightbox = dynamic(() => import('./PhotoLightbox'), { ssr: false })

/** `all` is every photo of its section; `detail` a close-up of the same piece (see SELECTED in lib/gallery.ts). */
export interface Work { photo: Photo; area: string; caption: string; all: Photo[]; detail?: { photo: Photo; at: string; zoom?: number; note: string } }

// Selected works. A click opens the photo in the viewer, among all the photos of its section.
export default function Works({ works, want }: { works: Work[]; want: string }) {
  const ua = useLocale() === 'ua'
  const t = useTranslations('portfolio')
  const [open, setOpen] = useState<{ photos: Photo[]; at: number } | null>(null)
  const wall = useRef<HTMLDivElement>(null)
  const show = (all: Photo[], p: Photo) => setOpen({ photos: all, at: all.findIndex(x => x.id === p.id) })
  const alt = (p: Photo) => p.alt?.[ua ? 1 : 0] ?? ''

  // a close-up slides out when a good part of its photo is in view, and stays out
  useEffect(() => {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = ''; io.unobserve(e.target) }
    }), { threshold: 0.35 })
    wall.current!.querySelectorAll('.hung:has(.hung__detail)').forEach(f => io.observe(f))
    return () => io.disconnect()
  }, [])

  return (
    <>
      <div className="works__wall" ref={wall}>
        {works.map(({ photo: p, area, caption, all, detail }) => (
          <figure key={p.id} className={`hung hung--${area}`}>
            <button type="button" onClick={() => show(all, p)}>
              <span className="hung__frame" style={{ aspectRatio: `${p.width} / ${p.height}`, backgroundColor: p.color }}>
                <span className="hung__photo">
                  <Image src={p.src} alt={alt(p)} fill sizes={p.width > p.height ? '(min-width: 900px) 58vw, 94vw' : '(min-width: 900px) 32vw, 46vw'} />
                </span>
              </span>
              <span className="hung__caption">{caption}</span>
              {detail && <span className="hung__note">{detail.note}</span>}
            </button>
            {detail && (
              <button type="button" className="hung__detail" style={{ backgroundColor: detail.photo.color }} aria-label={t('zoom', { what: alt(detail.photo) })} onClick={() => show(all, detail.photo)}>
                <Image src={detail.photo.src} alt="" fill sizes={`(min-width: 900px) ${Math.round(28 * (detail.zoom ?? 1))}vw, ${Math.round(50 * (detail.zoom ?? 1))}vw`} style={{ objectPosition: detail.at, transformOrigin: detail.at, transform: `scale(${detail.zoom ?? 1})` }} />
              </button>
            )}
          </figure>
        ))}
      </div>
      {open && <Lightbox {...open} ua={ua} want={want} onClose={() => setOpen(null)} />}
    </>
  )
}
