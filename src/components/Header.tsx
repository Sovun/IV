'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname as useFullPath } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { PHONE, PHONE_FMT, TELEGRAM } from '@/lib/workshop'
import { PhoneIcon, TelegramIcon } from './icons'

export default function Header() {
  const t = useTranslations('nav')
  const locale = useLocale()
  const path = usePathname()
  const full = useFullPath()
  const other = locale === 'ua' ? 'en' : 'ua'
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)

  // on a phone the header steps aside while reading down and comes back on the way up; a large screen keeps it
  useEffect(() => {
    let last = scrollY
    const onScroll = () => {
      const y = scrollY, h = bar.current!
      h.toggleAttribute('data-solid', y > 40)
      if (Math.abs(y - last) < 6) return
      h.toggleAttribute('data-away', y > 240 && y > last)
      last = y
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])

  const [at, setAt] = useState(full)
  if (at !== full) { setAt(full); setOpen(false) }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.documentElement.classList.add('menu-open')
    addEventListener('keydown', onKey)
    return () => { document.documentElement.classList.remove('menu-open'); removeEventListener('keydown', onKey) }
  }, [open])

  const home = `/${locale}`
  const links = [
    { href: `/${locale}/portfolio`, label: t('works'), here: path.startsWith('/portfolio') },
    { href: `${home}#workshop`, label: t('workshop'), here: false },
    { href: `${full.startsWith(`${home}/portfolio`) ? '' : home}#contact`, label: t('contact'), here: false },
  ]

  return (
    <header className="head" ref={bar} data-open={open || undefined}>
      <div className="head__in">
        <a className="head__logo" href={home} aria-label={t('home')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo/ivolga-en.svg" alt="Ivolga" width={808} height={232} />
        </a>
        <nav id="menu" className="head__nav" aria-label={t('menu')}>
          {links.map(l => <a key={l.href} href={l.href} aria-current={l.here ? 'page' : undefined} onClick={() => setOpen(false)}>{l.label}</a>)}
        </nav>
        <div className="head__side">
          <a className="head__phone" href={`tel:${PHONE}`}><PhoneIcon /><span>{PHONE_FMT}</span></a>
          <a className="head__tg" href={TELEGRAM} target="_blank" rel="noopener" aria-label="Telegram"><TelegramIcon /></a>
          <a className="head__lang" href={`/${other}${path === '/' ? '' : path}`} hrefLang={other === 'ua' ? 'uk' : 'en'} lang={other === 'ua' ? 'uk' : 'en'} aria-label={t('language')} data-own>
            {other.toUpperCase()}
          </a>
          <button className="head__burger" type="button" aria-expanded={open} aria-controls="menu" aria-label={t(open ? 'close' : 'menu')} onClick={() => setOpen(o => !o)}><i /><i /></button>
        </div>
      </div>
    </header>
  )
}
