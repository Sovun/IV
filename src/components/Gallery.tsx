'use client'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocale, useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import type { Photo } from '@/lib/gallery'

const Lightbox = dynamic(() => import('./PhotoLightbox'), { ssr: false })

// Rows of equal height: every photo keeps its own shape and the row always fills the width. The strongest
// photos come first, the last place is a closed front with the rest behind it.
export default function Gallery({ photos, first }: { photos: Photo[]; first: number }) {
  const t = useTranslations('portfolio')
  const ua = useLocale() === 'ua'
  const [all, setAll] = useState(photos.length <= first)
  const [at, setAt] = useState(-1)
  const list = useRef<HTMLUListElement>(null)
  const showAll = () => {
    flushSync(() => setAll(true))
    list.current!.children[first].querySelector('button')!.focus({ preventScroll: true })
  }
  const alt = (p: Photo) => p.alt?.[ua ? 1 : 0] ?? ''
  return (
    <>
      <ul className="wall" ref={list}>
        {(all ? photos : photos.slice(0, first)).map((p, i) => {
          const ratio = p.width / p.height
          return (
            <li key={p.id} style={{ '--ratio': ratio } as React.CSSProperties}>
              <button type="button" className="hung__frame" onClick={() => setAt(i)} aria-label={t('zoom', { what: alt(p) })} style={{ backgroundColor: p.color }}>
                <span className="hung__photo">
                  <Image src={p.src} alt={alt(p)} fill sizes={`(min-width: 900px) ${Math.round(ratio * 26)}vw, ${ratio > 1 ? 94 : 47}vw`} loading={i < 3 ? 'eager' : 'lazy'} />
                </span>
              </button>
            </li>
          )
        })}
        {!all && (
          <li className="wall__more">
            <button type="button" onClick={showAll}>{t('more', { count: photos.length - first })}</button>
          </li>
        )}
      </ul>
      {at >= 0 && <Lightbox photos={photos} at={at} ua={ua} want={t('want')} onClose={() => setAt(-1)} />}
    </>
  )
}
