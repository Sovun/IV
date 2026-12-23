'use client'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { CellSpec, HeroScene, Hold, Layout } from '@/cabinet/hero-scene'
import { softClose, smooth, clamp } from '@/cabinet/ease'
import { getFinish, onFinish } from '@/lib/finish'
import type { Section } from '@/lib/sections'
import { cover, preloadLead } from '@/motion/veil'
import { motionOn } from '@/motion/Motion'
import Swatches from './Swatches'

export interface HeroItem { section: Section; href: string; label: string; alt: string }

interface Props {
  items: HeroItem[]
  title: [string, string]
  lede: string
  cta: string
  ctaHref: string
  more: string
  fit: string
  room: { caption: string; link: string; alt: string }
}

const WIDE = '(min-width: 900px)'
// the tall oven cabinet on the left of the kitchen photo: what a narrow screen is brought closer to
const OVEN = { x: 0.3, y: 0.58, zoom: 1.7, aim: 0.1 }

export default function Hero({ items, title, lede, cta, ctaHref, more, fit, room }: Props) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dims = useRef<HTMLSpanElement>(null)
  const router = useRouter()
  const [layout, setLayout] = useState(0)

  // the cabinet really is measured from this window; say so with the live numbers
  useEffect(() => {
    const write = () => { if (dims.current) dims.current.textContent = `${innerWidth} × ${innerHeight}` }
    write()
    addEventListener('resize', write)
    return () => removeEventListener('resize', write)
  }, [])

  useEffect(() => {
    const el = root.current!, cv = canvas.current!
    const stage = el.querySelector<HTMLElement>('.hero__stage')!
    const wall = el.querySelector<HTMLElement>('.hero__wall')!
    const roomEl = el.querySelector<HTMLElement>('.hero__room')!
    const photo = roomEl.querySelector('img')!
    const cells = [...el.querySelectorAll<HTMLElement>('[data-cell]')]
    const faces = cells.map(c => c.querySelector<HTMLElement>('.cell__face')!), tags = cells.map(c => c.querySelector('.cell__tag')!)
    if (!motionOn()) return
    // the wide and the narrow page are two different cabinets: build the other one when the window changes sides
    const mq = matchMedia(WIDE), swap = () => setLayout(n => n + 1)
    mq.addEventListener('change', swap)
    roomEl.inert = true                     // until the visitor has walked in
    gsap.registerPlugin(ScrollTrigger)

    let scene: HeroScene | null = null
    let dead = false
    const undo: (() => void)[] = []
    const on = <K extends keyof HTMLElementEventMap>(t: EventTarget, k: K | string, f: (e: Event) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k, f, o); undo.push(() => t.removeEventListener(k, f, o))
    }

    // the files themselves, not the page's <img>: with srcset those report a size of their own
    let files: HTMLImageElement[] = []
    const loadFiles = () => Promise.all(cells.map(async c => {
      const img = c.querySelector('img')!
      await img.decode().catch(() => {})
      const f = new window.Image(); f.src = img.currentSrc; await f.decode()
      return f
    }))

    const measure = (): Layout => {
      const s = stage.getBoundingClientRect()
      const box = (n: Element) => { const r = n.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height } }
      const specs: CellSpec[] = cells.map((c, i) => ({ ...box(c), front: items[i].section.front, img: files[i] }))
      const wide = matchMedia(WIDE).matches
      const union = (l: CellSpec[]) => {
        const x = Math.min(...l.map(c => c.x)), y = Math.min(...l.map(c => c.y))
        return { x, y, w: Math.max(...l.map(c => c.x + c.w)) - x, h: Math.max(...l.map(c => c.y + c.h)) - y }
      }
      const low = specs.filter((_, i) => cells[i].dataset.run === 'low'), tall = specs.filter((_, i) => cells[i].dataset.run !== 'low')
      const runs = wide ? [{ ...union(low), top: true }, { ...union(tall), top: false }] : [{ ...union(specs), top: true }]
      return { width: s.width, height: s.height, cells: specs, runs, floor: box(el.querySelector('.hero__floor')!).y }
    }

    const start = async () => {
      const wide = matchMedia(WIDE).matches
      let mod: typeof import('@/cabinet/hero-scene')
      try {
        mod = await import('@/cabinet/hero-scene')
        files = await loadFiles()
        if (dead) return
        wall.style.transform = 'none'
        scene = new mod.HeroScene(cv, !wide)
        await scene.kit.set(getFinish())
      } catch (err) {
        console.warn('Cabinet runs without WebGL:', err)
        document.documentElement.classList.add('no-gl')
        scene = null
        ScrollTrigger.refresh()
        return
      }
      if (dead) { scene.dispose(); return }
      const sc = scene
      const build = () => {
        sc.build(measure())
        cells.forEach((c, i) => {
          const e = sc.inset(i), f = items[i].section.front
          c.style.setProperty('--panel', `${sc.panel(i)}px`)
          c.style.setProperty('--in-x', `${f === 'right' ? -e.right : e.left}px`)
          c.style.setProperty('--in-y', `${-e.bottom}px`)
        })
      }
      build()
      sc.render()
      el.classList.add('is-gl')

      // ── doors ──
      const state = items.map((it, i) => ({ v: sc.amount(i), rest: wide ? it.section.rest : Math.max(it.section.rest, 0.82), own: false }))        // own: left there by the visitor
      const paint = (i: number) => sc.open(i, state[i].v)
      // a label is printed on the front and turns with it; once there is room it is on the photo, past the front's edge
      const label = (i: number) => {
        const c = cells[i], f = items[i].section.front, was = c.dataset.lit, lit = sc.clear(i, was === 'yes')
        if (was !== (lit ? 'yes' : 'no')) {
          c.dataset.lit = lit ? 'yes' : 'no'
          if (was) tags[i].animate({ opacity: [0, 0, 1] }, 320)
        }
        if (f === 'niche') return
        faces[i].style.transform = lit ? 'none' : sc.face(i)
        const e = sc.inset(i), own = f === 'down' ? e.bottom + 6 : f === 'right' ? e.right + 2 : e.left + 2        // how far in it stands anyway, less a gap
        if (lit) c.style.setProperty('--clear', `${Math.max(0, sc.cover(i) - own).toFixed(1)}px`)
      }
      items.forEach((_, i) => paint(i))
      const swing = (i: number, to: number, delay = 0, pace = 1) => {
        if (items[i].section.front === 'niche') return null
        const opening = to > state[i].v
        return gsap.to(state[i], {
          v: to, delay, duration: (opening ? 0.95 : 1.15) * pace, ease: opening ? 'power3.inOut' : softClose, overwrite: true, onUpdate: () => paint(i),
        })
      }
      // first look: the doors open one after another
      const fronts = items.map((_, i) => i).filter(i => items[i].section.front !== 'niche')
      const order = [...fronts].sort((a, b) => cells[a].offsetLeft + cells[a].offsetTop - cells[b].offsetLeft - cells[b].offsetTop)
      order.forEach((i, n) => swing(i, state[i].rest, wide ? 0.1 + n * 0.11 : 0))

      cells.forEach((c, i) => {
        const a = c.querySelector('a')!
        on(a, 'focus', () => { if (a.matches(':focus-visible')) { swing(i, 1); preloadLead(items[i].section.lead) } })
        on(a, 'blur', () => { swing(i, state[i].rest) })
      })

      // ── the pointer and the hand ──
      // Pointing at a compartment opens it. A front can be pulled: it follows the hand and stays exactly where it is left.
      // From then on it is the visitor's, and pointing at it moves it no more.
      let walked = 0, stepping = false
      let at = -1, onFront = false
      let hand: { hold: Hold; cell: number; x: number; y: number; moved: boolean; to: number } | null = null
      const under = (e: PointerEvent) => {
        const t = e.target as Element, cell = cells.indexOf(t.closest<HTMLElement>('[data-cell]')!), r = stage.getBoundingClientRect()
        const x = e.clientX - r.left, y = e.clientY - r.top
        return { cell, x, y, hold: cell < 0 && t.closest('a, button') ? null : sc.pick(x, y) }
      }
      const point = (i: number, front: boolean) => {
        if (i === at && front === onFront) return
        const came = i !== at
        if (came && at >= 0) swing(at, state[at].rest)
        at = i; onFront = front
        if (i < 0) return
        if (front) return
        if (!state[i].own) swing(i, 1)
        preloadLead(items[i].section.lead)
      }
      const open = (i: number) => state[i].v > (state[i].own ? 0.02 : 0.5)
      const leave = (i: number, to: number) => {
        const s = state[i]
        s.rest = to; s.own = true; at = i; onFront = to > 0
        swing(i, to, 0, 0.35 + 0.65 * Math.abs(to - s.v))
      }
      const letGo = () => {
        if (!hand?.moved) return
        leave(hand.hold.i, hand.to < 0.03 ? 0 : hand.to)        // the catch takes a front that is all but shut
        delete stage.dataset.hand
      }
      if (wide) {
        on(stage, 'pointermove', ev => {
          const e = ev as PointerEvent
          if (e.pointerType === 'touch' || stepping) return
          if (walked > 0.02) { if (hand?.moved) { letGo(); hand = null } return }
          if (hand && !e.buttons) hand = null          // let go of somewhere the page did not hear about
          if (!hand) {
            const { cell, hold } = under(e), front = !!hold && open(hold.i)
            if (hold) stage.dataset.hand = 'near'; else delete stage.dataset.hand
            return point(front ? hold.i : cell, front)
          }
          if (!hand.moved) {
            if (Math.hypot(e.clientX - hand.x, e.clientY - hand.y) < 5) return
            hand.moved = true; stage.dataset.hand = 'on'; stage.setPointerCapture(e.pointerId)
          }
          const r = stage.getBoundingClientRect(), i = hand.hold.i, to = sc.pull(hand.hold, e.clientX - r.left, e.clientY - r.top)
          hand.to = to
          gsap.to(state[i], { v: to, duration: 0.18, ease: 'power2.out', overwrite: true, onUpdate: () => paint(i) })
        })
        on(stage, 'pointerdown', ev => {
          const e = ev as PointerEvent
          hand = null
          if (e.pointerType === 'touch' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || stepping || walked > 0.02) return
          const { hold, cell } = under(e)
          if (hold) hand = { hold, cell, x: e.clientX, y: e.clientY, moved: false, to: 0 }
        })
        on(stage, 'mousedown', e => { if (hand) e.preventDefault() })          // or the browser drags the link and selects the text
        on(stage, 'pointercancel', () => { letGo(); hand = null })
        on(stage, 'pointerup', letGo)
        on(stage, 'pointerleave', () => { if (!hand?.moved && !stepping) { point(-1, false); delete stage.dataset.hand } })
        // a pulled door is not a click; a click on an open front pushes it shut; on a closed one it is the link's own.
        // Heard on the window, ahead of the page's own handler for links (Motion), which would leave for the section
        on(window, 'click', ev => {
          const h = hand; hand = null
          if (!h || (ev as MouseEvent).detail === 0 || !stage.contains(ev.target as Node)) return
          const i = h.hold.i, shut = open(i)
          if (!h.moved && !shut && h.cell === i) return
          ev.preventDefault(); ev.stopPropagation()
          if (!h.moved) leave(i, shut ? 0 : 1)
        }, { capture: true })
      }

      // ── eye ──
      const eye = { x: 0, y: 0 }, ref = { w: stage.clientWidth, h: stage.clientHeight }
      const ex = gsap.quickTo(eye, 'x', { duration: 1.1, ease: 'power3.out' }), ey = gsap.quickTo(eye, 'y', { duration: 1.1, ease: 'power3.out' })
      if (wide) on(stage, 'pointermove', e => {
        const p = e as PointerEvent
        // the room stands still for a hand: it would move the front away from it
        if (stage.dataset.hand) { ex(eye.x); ey(eye.y); return }
        ex((p.clientX / innerWidth - 0.5) * ref.w * 0.34); ey(-(p.clientY / innerHeight - 0.5) * ref.h * 0.26)
      }, { passive: true })

      // ── clock ──
      const kitchen = items.findIndex(it => it.section.slug === 'kitchens')
      let inView = true
      const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting }, { rootMargin: '80px' })
      io.observe(stage); undo.push(() => io.disconnect())
      const tick = (t: number) => {
        if (!inView || document.hidden) return
        if (wide) sc.look(eye.x + Math.sin(t * 0.42) * 26, eye.y + Math.cos(t * 0.31) * 12)
        else {
          const r = stage.getBoundingClientRect()
          const y = Math.round((r.top + r.height / 2 - innerHeight / 2) * 0.55)
          if (y !== Math.round(eye.y)) { eye.y = y; sc.look(0, y) }
          const c = cells[kitchen].getBoundingClientRect(), k = smooth(0.7, 0.2, (c.top + c.height / 2) / innerHeight)
          sc.lean(kitchen, 1 + (OVEN.zoom - 1) * k, OVEN.x, OVEN.y)
        }
        if (sc.render()) items.forEach((_, i) => label(i))
      }
      gsap.ticker.add(tick); undo.push(() => gsap.ticker.remove(tick))

      // ── walking in ──
      const place = (i: number, p: number, aim?: number) => {
        const d = sc.walkIn(i, p, aim)
        wall.style.transform = p > 0 ? `scale(${d.s}) translate(${-d.x}px, ${d.y}px)` : 'none'
        wall.style.setProperty('--away', String(1 - smooth(0.02, 0.3, p)))
        cv.style.opacity = '1'
      }
      const aim = () => (innerWidth < innerHeight ? OVEN.aim : 0.5)       // matches .hero__room img in globals.css
      if (wide) {
        const st = ScrollTrigger.create({
          trigger: el, start: 'top top', end: 'bottom top', scrub: true,
          onUpdate: ({ progress }) => {
            const u = (progress * el.offsetHeight) / (el.offsetHeight - ref.h)       // 1 where the stage lets go of the window
            const far = walkAt(u), p = Math.min(1, far)
            if (p !== walked) { walked = p; place(kitchen, p, aim()) }
            // the page's own photo takes over at the size the scene has reached, and only ever comes closer
            roomEl.style.opacity = String(smooth(THERE - 0.03, THERE, u))
            photo.style.scale = String(sc.dom.k * Math.pow(sc.dom.end, far - p))
            photo.style.translate = `${sc.dom.px}px ${sc.dom.py}px`
            roomEl.classList.toggle('is-there', u > THERE)
            roomEl.inert = u <= THERE
            wall.inert = u > 0.4
          },
        })
        undo.push(() => st.kill())
      }

      // a clicked door: open it, step inside, and the next page starts from that photo
      cells.forEach((c, i) => on(c.querySelector('a')!, 'click', async ev => {
        const e = ev as MouseEvent
        if (!wide || walked > 0.02 || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault(); e.stopPropagation()
        const { href, section } = items[i]
        stepping = true
        router.prefetch(href); preloadLead(section.lead)
        swing(i, 1)
        const w = { p: 0 }
        await gsap.to(w, { p: 1, duration: 1.35, delay: 0.18, ease: 'power3.inOut', onUpdate: () => { walked = w.p; place(i, w.p) } })
        await cover(section.lead, sc.dom.k)
        document.dispatchEvent(new Event('step'))
        router.push(href, { scroll: false })
      }))

      // ── finish and size ──
      undo.push(onFinish(async () => {
        const id = getFinish()
        await sc.kit.stage(id)
        if (dead || id !== getFinish()) return
        const w = stage.clientWidth
        gsap.fromTo(sc.kit.uniforms.uEdge, { value: -w / 2 - 40 }, {
          value: w / 2 + 40, duration: 1.1, ease: 'power2.inOut', overwrite: true,
          onUpdate: () => { sc.dirty = true }, onComplete: () => { sc.kit.commit(); sc.dirty = true },
        })
      }))
      let last = `${stage.clientWidth}x${stage.clientHeight}`, timer = 0
      const ro = new ResizeObserver(() => {
        const now = `${stage.clientWidth}x${stage.clientHeight}`
        if (now === last) return
        last = now
        clearTimeout(timer)
        timer = window.setTimeout(() => {
          const t = wall.style.transform; wall.style.transform = 'none'
          ref.w = stage.clientWidth; ref.h = stage.clientHeight
          build(); wall.style.transform = t
          items.forEach((_, i) => paint(i))
          if (wide) place(kitchen, walked, aim())
        }, 120)
      })
      ro.observe(stage); undo.push(() => { ro.disconnect(); clearTimeout(timer) })
    }
    start()
    return () => {
      dead = true; mq.removeEventListener('change', swap); undo.forEach(f => f()); scene?.dispose()
      el.classList.remove('is-gl'); wall.style.cssText = ''; wall.inert = false; roomEl.style.opacity = ''; photo.style.scale = photo.style.translate = ''; roomEl.classList.remove('is-there')
    }
    // the scene is built once per visit of the page, and again for the other layout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout])

  const lead = items[0]
  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__stage">
        <canvas key={layout} className="hero__gl" ref={canvas} aria-hidden="true" />
        <div className="hero__wall">
          <div className="hero__copy">
            <h1><span>{title[0]}</span> <span>{title[1]}</span></h1>
            <p>{lede}</p>
            <div className="actions">
              <a className="btn" href={ctaHref}><span className="btn__face">{cta}</span><span className="btn__face" aria-hidden="true">{cta}</span></a>
              <a className="link" href="#works">{more}</a>
            </div>
          </div>
          <Swatches />
          <ul className="cabinet">
            {items.map(({ section, href, label, alt }, i) => (
              <li key={section.slug} data-cell data-run={['kitchens', 'decor', 'tables'].includes(section.slug) ? 'low' : 'tall'} data-front={section.front} className={`cell cell--${section.slug}`}>
                <a href={href} data-step={section.lead}>
                  <Image data-photo src={section.lead} alt={alt} fill sizes={i === 0 ? '100vw' : '(min-width: 900px) 30vw, 60vw'} loading="eager" fetchPriority={i === 0 ? 'high' : 'auto'} />
                  <span className="cell__front" aria-hidden="true" />
                  <span className="cell__face"><span className="cell__tag">{label}</span></span>
                </a>
              </li>
            ))}
          </ul>
          <div className="hero__floor">
            <p>{fit} <span ref={dims} /></p>
          </div>
        </div>
        <figure className="hero__room">
          <Image src={lead.section.lead} alt={room.alt} fill sizes="100vw" loading="lazy" />
          <figcaption>
            <span>{room.caption}</span>
            <a className="link link--light" href={lead.href} data-step={lead.section.lead}>{room.link}</a>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}

// The walk at `u`, the scroll counted in pinned lengths; 1 is the photo filling the window. It arrives with a little
// speed left, which dies out while the page is already moving on: no stop, and no step back.
const START = 0.03, THERE = 0.86, SPEED = 0.25, BEYOND = 0.045
function walkAt(u: number) {
  const t = clamp((u - START) / (THERE - START))
  if (t < 1) return (SPEED - 2) * t ** 3 + (3 - SPEED) * t * t
  return 1 + BEYOND * (1 - Math.exp((-SPEED * (u - THERE)) / ((THERE - START) * BEYOND)))
}
