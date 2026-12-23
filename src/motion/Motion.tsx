'use client'
import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { grow, lift, preloadLead, shut } from './veil'

export const motionOn = () => !matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis: Lenis | null = null
export function scrollToTarget(target: string | number, instant = false) {
  if (lenis) { lenis.resize(); lenis.scrollTo(target, { immediate: instant, force: true, duration: 1.3 }); return }        // resize: a new page may be taller than the last one
  if (typeof target === 'number') scrollTo({ top: target, behavior: 'instant' })
  else document.querySelector(target)?.scrollIntoView({ behavior: instant || !motionOn() ? 'instant' : 'smooth' })
}

// One clock (GSAP's ticker) drives smooth scrolling and every scene. Internal links step into the photo
// they carry (data-step="/lead/x.jpg"), or cross a plain veil. Rendered once, last in the layout.
export default function Motion() {
  const router = useRouter()
  const pathname = usePathname()
  const busy = useRef(false)
  const first = useRef(true)
  const pushed = useRef(false)

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    if (!motionOn() || matchMedia('(pointer: coarse)').matches) return
    const l = (lenis = new Lenis({ lerp: 0.12, anchors: false, prevent: n => n.classList?.contains('yarl__root') }))
    l.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => l.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); l.destroy(); lenis = null }
  }, [])

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest('a')
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-own')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || !/^https?:/.test(url.protocol)) return
      if (url.pathname === location.pathname) {
        if (url.hash && document.querySelector(url.hash)) {
          e.preventDefault()
          history.replaceState(history.state, '', url.hash)
          scrollToTarget(url.hash)
          document.querySelector<HTMLElement>(url.hash)?.focus({ preventScroll: true })
        }
        return
      }
      if (!motionOn()) return
      e.preventDefault()
      if (busy.current) return
      busy.current = true
      const href = url.pathname + url.search + url.hash
      router.prefetch(href)
      const src = a.dataset.step
      const box = src && (a.querySelector('[data-photo]') ?? a).getBoundingClientRect()
      if (src && box) await grow(src, box)
      else await shut()
      pushed.current = true
      router.push(href, { scroll: false })
    }
    const onEnter = (e: Event) => {
      const a = (e.target as Element).closest?.<HTMLElement>('a[data-step]')
      if (a?.dataset.step) preloadLead(a.dataset.step)
    }
    const own = () => { pushed.current = true }
    document.addEventListener('click', onClick, true)
    document.addEventListener('pointerover', onEnter, { passive: true })
    document.addEventListener('step', own)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('pointerover', onEnter)
      document.removeEventListener('step', own)
    }
  }, [router])

  useEffect(() => {
    if (first.current) { first.current = false; return }
    const byLink = pushed.current
    pushed.current = false
    busy.current = false
    if (byLink) scrollToTarget(location.hash && document.querySelector(location.hash) ? location.hash : 0, true)
    requestAnimationFrame(() => { ScrollTrigger.refresh(); lift() })
  }, [pathname])

  return null
}
