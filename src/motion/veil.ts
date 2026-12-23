// Stepping into a photo. The photo a visitor clicked grows until it fills the window, the next page loads
// behind it, and the page opens with the same photo in the same place, so there is no cut.
import { gsap } from 'gsap'

const veil = () => document.getElementById('veil')
const picture = () => {
  const v = veil()!
  return v.querySelector('img') ?? v.appendChild(Object.assign(new Image(), { alt: '' }))
}
export const leadUrl = (src: string) =>
  `/_next/image?url=${encodeURIComponent(src)}&w=${innerWidth * Math.min(devicePixelRatio, 2) > 1920 ? 3840 : innerWidth < 900 ? 1200 : 1920}&q=75`

const ready = new Map<string, Promise<void>>()
export function preloadLead(src: string) {
  let p = ready.get(src)
  if (!p) {
    const i = new Image(); i.src = leadUrl(src)
    p = i.decode().catch(() => {})
    ready.set(src, p)
  }
  return p
}

function show(src: string) {
  const v = veil()!, img = picture()
  img.src = leadUrl(src)
  gsap.set(v, { display: 'block', autoAlpha: 1, clipPath: 'inset(0px)' })
  return { v, img }
}

/** Covers the window with a photo that already fills it (the end of the walk into a compartment). */
export async function cover(src: string, from = 1) {
  await Promise.race([preloadLead(src), new Promise(r => setTimeout(r, 500))])
  const { v, img } = show(src)
  gsap.fromTo(img, { x: 0, y: 0, scale: from }, { scale: 1, duration: 0.9, ease: 'power3.out' })
  await gsap.fromTo(v, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.22, ease: 'none' })
}

/** Grows a photo from where it hangs to the whole window. */
export async function grow(src: string, from: DOMRect) {
  await Promise.race([preloadLead(src), new Promise(r => setTimeout(r, 350))])
  const { v, img } = show(src)
  const W = innerWidth, H = innerHeight
  const s = Math.max(from.width / W, from.height / H)
  const x = from.left + from.width / 2 - W / 2, y = from.top + from.height / 2 - H / 2
  const box = `inset(${from.top}px ${W - from.right}px ${H - from.bottom}px ${from.left}px)`
  gsap.set(img, { transformOrigin: '50% 50%' })
  const tl = gsap.timeline()
  tl.fromTo(v, { clipPath: box }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 0.95, ease: 'power3.inOut' }, 0)
  tl.fromTo(img, { x, y, scale: s }, { x: 0, y: 0, scale: 1, duration: 0.95, ease: 'power3.inOut' }, 0)
  await tl
}

const leaves = () => {
  const v = veil()!
  if (!v.querySelector('.leaf')) v.append(...['left', 'right'].map(side => Object.assign(document.createElement('i'), { className: `leaf leaf--${side}` })))
  return [v.querySelector('.leaf--left')!, v.querySelector('.leaf--right')!]
}

/** Step to a page that has no lead photo: two white doors shut on this page and open on the next. */
export async function shut() {
  const v = veil()!, [l, r] = leaves()
  picture().removeAttribute('src')
  gsap.set(v, { display: 'block', autoAlpha: 1, clipPath: 'none', background: 'none' })
  await gsap.timeline({ defaults: { duration: 0.55, ease: 'power3.inOut' } })
    .fromTo(l, { rotateY: -92, visibility: 'visible' }, { rotateY: 0 }, 0)
    .fromTo(r, { rotateY: 92, visibility: 'visible' }, { rotateY: 0 }, 0)
}

/** The new page is in place: settle the veil onto its lead photo, or lift it. */
export async function lift() {
  const v = veil()
  if (!v || getComputedStyle(v).display === 'none') return
  const lead = document.querySelector<HTMLElement>('[data-lead]')
  const hasPhoto = !!picture().getAttribute('src')
  if (!hasPhoto) {
    const [l, r] = leaves()
    await gsap.timeline({ defaults: { duration: 0.8, ease: 'power3.inOut' } }).to(l, { rotateY: -92 }, 0.08).to(r, { rotateY: 92 }, 0.08)
    gsap.set([l, r], { visibility: 'hidden' })
    gsap.set(v, { display: 'none', clearProps: 'background' })
    return
  }
  if (lead && hasPhoto) {
    const img = lead.querySelector('img')
    if (img) await Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 900))])
    const cut = Math.max(0, innerHeight - lead.getBoundingClientRect().bottom)
    await gsap.to(v, { clipPath: `inset(0px 0px ${cut}px 0px)`, duration: 0.8, ease: 'power3.inOut' })
  }
  await gsap.to(v, { autoAlpha: 0, duration: 0.3, ease: 'power1.out' })
  gsap.set(v, { display: 'none' })
}
