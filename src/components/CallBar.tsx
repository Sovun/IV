'use client'
import { useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { PHONE, TELEGRAM } from '@/lib/workshop'
import { PhoneIcon, TelegramIcon } from './icons'

// Phones only: call and write stay under the thumb after the first screen, and leave when the
// request form's own button is on screen.
export default function CallBar() {
  const t = useTranslations('request')
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let past = false, form = false
    const apply = () => { const on = past && !form; bar.current!.toggleAttribute('data-on', on); bar.current!.inert = !on }
    const onScroll = () => { const p = scrollY > innerHeight * 0.8; if (p !== past) { past = p; apply() } }
    const io = new IntersectionObserver(([e]) => { form = e.isIntersecting; apply() }, { rootMargin: '0px 0px -10% 0px' })
    const target = document.querySelector('#contact .btn')
    if (target) io.observe(target)
    apply(); onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => { io.disconnect(); removeEventListener('scroll', onScroll) }
  }, [])
  return (
    <div className="callbar" ref={bar}>
      <a href={`tel:${PHONE}`}><PhoneIcon />{t('call')}</a>
      <a href={TELEGRAM} target="_blank" rel="noopener"><TelegramIcon />{t('write')}</a>
    </div>
  )
}
