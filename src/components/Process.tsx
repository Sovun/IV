'use client'
import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { BuildScene } from '@/cabinet/build-scene'
import type { Words } from '@/cabinet/drafting'
import { getFinish, onFinish } from '@/lib/finish'
import { motionOn } from '@/motion/Motion'

export interface Step { title: string; text: string }

// Four steps told by one wardrobe that is surveyed, drawn up, made and hung. Scrolling picks the step; the step then
// plays to its end by itself, so wherever the visitor stops the picture is finished.
export default function Process({ title, steps, words }: { title: string; steps: Step[]; words: Words }) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const paper = useRef<HTMLCanvasElement>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const el = root.current!, cv = canvas.current!
    if (!motionOn() || document.documentElement.classList.contains('no-gl') || !matchMedia('(min-height: 500px)').matches) return
    gsap.registerPlugin(ScrollTrigger)
    const at = { p: 0 }
    let now = -1
    let scene: BuildScene | null = null, dead = false, near = false, asked = false
    const undo: (() => void)[] = []

    const load = async () => {
      if (asked || dead) return
      asked = true
      try {
        const { BuildScene, STOPS } = await import('@/cabinet/build-scene')
        stops = STOPS
        if (dead) return
        scene = new BuildScene(cv, paper.current!, words, !matchMedia('(min-width: 900px)').matches)
        await scene.kit.set(getFinish())
      } catch { document.documentElement.classList.add('no-gl'); ScrollTrigger.refresh(); return }
      if (dead) { scene.dispose(); return }
      const sc = scene
      // the canvas covers the whole stage, so no part is cut on its way in; the view is where the piece stands
      const view = cv.parentElement!
      const size = () => { if (cv.clientWidth) sc.size(cv.clientWidth, cv.clientHeight, view.offsetLeft, view.offsetTop, view.offsetWidth, view.offsetHeight) }
      size()
      const ro = new ResizeObserver(size); ro.observe(view); undo.push(() => ro.disconnect())
      await sc.warm()
      if (dead) return
      sc.set(at.p)
      play()
      const tick = (t: number) => {
        if (!near || document.hidden) return
        sc.drift(Math.sin(t * 0.35) * 0.035)
        sc.render()
      }
      gsap.ticker.add(tick); undo.push(() => gsap.ticker.remove(tick))
      undo.push(onFinish(async () => { await sc.kit.set(getFinish()); sc.dirty = true }))
      el.classList.add('is-gl')
    }

    let stops: number[] = []
    const play = () => {
      if (!scene || now < 0) return
      const to = stops[now]
      gsap.to(at, { p: to, duration: Math.min(1.45, 0.3 + Math.abs(to - at.p) * 2.25), ease: 'power1.inOut', overwrite: true, onUpdate: () => scene!.set(at.p) })
    }
    const go = (i: number) => { if (i !== now) { now = i; setStep(i); play() } }
    const st = ScrollTrigger.create({
      trigger: el, start: 'top top', end: 'bottom bottom',
      onUpdate: ({ progress }) => go(Math.min(3, Math.floor(progress * 4.0001))),
    })
    const enter = ScrollTrigger.create({ trigger: el, start: 'top 55%', onEnter: () => { if (now < 0) go(0) } })
    undo.push(() => st.kill(), () => enter.kill(), () => gsap.killTweensOf(at))
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting
      if (near) load()
    }, { rootMargin: '60% 0px' })
    io.observe(el); undo.push(() => io.disconnect())
    const early = setTimeout(load, 2600); undo.push(() => clearTimeout(early))     // while the first screen is being read
    return () => { dead = true; undo.forEach(f => f()); scene?.dispose() }
    // the scene is built once per visit of the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section className="process" id="process" ref={root} style={{ '--step': step } as React.CSSProperties}>
      <div className="process__stage">
        <div className="process__text">
          <h2>{title}</h2>
          <ol>
            {steps.map((s, i) => (
              <li key={s.title} data-now={i === step || undefined} data-done={i < step || undefined}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="process__view" aria-hidden="true"><canvas ref={canvas} /><canvas ref={paper} /></div>
      </div>
    </section>
  )
}
