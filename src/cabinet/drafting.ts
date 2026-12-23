// The survey and the working drawing, inked on a flat canvas over the 3D scene. Everything is given in the
// scene's own centimetres and goes through the scene's camera, so the figures lie on the walls they measure and the
// front view covers the wardrobe exactly. Line weights, arrows, slanted figures, blackened cuts, view marks and
// the order of the three views follow the usual drawing standards.
import { clamp, smooth } from './ease'
import { BAY, D, DOOR, DRAWER, FOOT, FRONT, GAP, GRIP, H, LEVEL, NICHE, RAIL, SHEET, SHELF, SHELVES, SOCKET, T, W, type Sheet } from './wardrobe'

type P2 = [number, number]
type Plane = (a: number, b: number) => [number, number, number]
export type Project = (x: number, y: number, z: number) => P2
export interface Words { name: string; scale: string; units: string; made: string; maker: string; client: string; cuts: [string, string] }

const INK = '#1D4A3D', PAPER = '#f8f9f6'
const TOP = FOOT + H, HALF = W / 2, IN = HALF - T, y0 = FOOT + T, y1 = TOP - T
const front: Plane = (a, b) => [a, b, D / 2]
const back: Plane = (a, b) => [a, b, -D / 2 - 1]
const side: Plane = (a, b) => [NICHE.w / 2, b, a]
const BAR = D / 2 + FRONT + GRIP.off                          // the back of a handle
const mm = (cm: number) => String(Math.round(cm * 10))

export class Drafting {
  private c: CanvasRenderingContext2D
  private font: string
  private w = 0; private h = 0; private dpr = 1
  private at: Project = () => [0, 0]
  private plane: Plane = front
  private px = 1            // screen pixels in a centimetre
  private fs = 13           // height of the lettering, px
  private fine = 1          // line weight factor
  private fade = 1

  constructor(private canvas: HTMLCanvasElement, private words: Words) {
    this.c = canvas.getContext('2d')!
    this.font = getComputedStyle(document.body).fontFamily
  }
  size(w: number, h: number) {
    this.dpr = Math.min(devicePixelRatio, 2); this.w = w; this.h = h
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr)
  }

  // ── pen ──
  private to(a: number, b: number): P2 { return this.at(...this.plane(a, b)) }
  private pen(weight: number, dash: number[] = [], alpha = 1) {
    const { c } = this
    c.strokeStyle = c.fillStyle = INK; c.lineWidth = weight * this.fine; c.setLineDash(dash); c.globalAlpha = this.fade * alpha
    c.lineCap = 'butt'; c.lineJoin = 'miter'
  }
  /** A line through the points, drawn as far as t. */
  private line(pts: P2[], t = 1) {
    if (t <= 0) return
    const q = pts.map(([a, b]) => this.to(a, b)), len = q.slice(1).map((p, i) => Math.hypot(p[0] - q[i][0], p[1] - q[i][1]))
    let left = len.reduce((s, l) => s + l, 0) * Math.min(1, t)
    this.c.beginPath(); this.c.moveTo(...q[0])
    for (let i = 0; i < len.length && left > 0; i++) {
      const k = Math.min(1, left / (len[i] || 1)); left -= len[i]
      this.c.lineTo(q[i][0] + (q[i + 1][0] - q[i][0]) * k, q[i][1] + (q[i + 1][1] - q[i][1]) * k)
    }
    this.c.stroke()
  }
  private fill(pts: P2[], color = INK) {
    this.c.beginPath(); pts.forEach(([a, b], i) => { const q = this.to(a, b); if (i) this.c.lineTo(...q); else this.c.moveTo(...q) })
    this.c.closePath(); this.c.fillStyle = color; this.c.fill()
  }
  private rect(l: number, b: number, r: number, t: number, k = 1) { this.line([[l, b], [r, b], [r, t], [l, t], [l, b]], k) }
  /** A board the cutting plane goes through. */
  private cut(l: number, b: number, r: number, t: number, k = 1) { if (k > 0) { this.fill([[l, b], [l + (r - l) * k, b], [l + (r - l) * k, t], [l, t]]) } }

  /** Lettering that lies in the plane it is written on: `dir` runs along the text. */
  private text(s: string, a: number, b: number, o: { dir?: P2; size?: number; align?: CanvasTextAlign; weight?: number; slant?: number } = {}) {
    const { c } = this, [dx, dy] = o.dir ?? [1, 0], sl = o.slant ?? 0.2
    const O = this.to(a, b), U = this.to(a + dx, b + dy), V = this.to(a - dy, b + dx), k = this.dpr / this.px
    const u = [(U[0] - O[0]) * k, (U[1] - O[1]) * k], v = [(V[0] - O[0]) * k, (V[1] - O[1]) * k]
    c.save()
    c.setTransform(u[0], u[1], -v[0], -v[1], O[0] * this.dpr, O[1] * this.dpr)
    c.transform(1, 0, -sl, 1, 0, 0)
    c.font = `${o.weight ?? 450} ${this.fs * (o.size ?? 1)}px ${this.font}`; c.textAlign = o.align ?? 'center'; c.fillStyle = INK
    c.fillText(s, 0, 0)
    c.restore()
  }
  private wide(s: string, size = 1) { this.c.font = `450 ${this.fs * size}px ${this.font}`; return this.c.measureText(s).width / this.px }

  /** A dimension from a to b, set `off` to the left of that direction. The figure sits over the line; a gap too
      narrow for it takes its arrows from outside and its figure past the first point. */
  private dim(a: P2, b: P2, off: number, value: string, t: number) {
    if (t <= 0) return
    const u = 1 / this.px, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n: P2 = [-d[1], d[0]]
    const on = (s: number, o: number): P2 => [a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o]
    const ext = smooth(0, 0.35, t), run = smooth(0.15, 0.8, t), sign = Math.sign(off)
    this.pen(0.8, [], 0.85)
    if (off) for (const s of [0, L]) this.line([on(s, sign * 3 * u), on(s, off + sign * 4 * u)], ext)
    const tight = L < 24 * u, mid = L / 2, arrow = 10 * u
    if (tight) { this.line([on(-16 * u - this.wide(value) - 6 * u, off), on(L + 16 * u, off)], run) }
    else this.line([on(mid - mid * run, off), on(mid + mid * run, off)])
    this.pen(0.8, [], smooth(0.5, 0.8, t))
    for (const [s, f] of [[mid - mid * run, tight ? -1 : 1], [mid + mid * run, tight ? 1 : -1]] as P2[])
      this.fill([on(s, off), on(s + f * arrow, off + 1.75 * u * this.fine), on(s + f * arrow, off - 1.75 * u * this.fine)])
    this.pen(0.8, [], smooth(0.35, 0.7, t))
    const [ta, tb] = on(tight ? -14 * u - this.wide(value) / 2 : mid, off + 4.5 * u)
    this.text(value, ta, tb, { dir: d })
  }
  /** Several dimensions in one row, one after the other. */
  private chain(pts: [P2, P2][], off: number, t: number) {
    pts.forEach(([a, b], i) => this.dim(a, b, off, mm(Math.hypot(b[0] - a[0], b[1] - a[1])), clamp(t * (1 + 0.12 * (pts.length - 1)) - i * 0.12)))
  }

  // ── sheets ──
  draw(p: number, at: Project, px: number, kind: Sheet) {
    const { c } = this, full = kind !== 'compact'
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.globalAlpha = 1
    c.clearRect(0, 0, this.w, this.h)
    this.at = at; this.px = px; this.fine = full ? 1 : 0.8
    if (p < 0.27) { this.fs = full ? 14.5 : 12; this.fade = 1 - smooth(0.19, 0.25, p); this.survey(p / 0.19, full) }
    if (p > 0.22 && p < 0.55) { this.fs = full ? Math.max(10.5, 7.3 * px) : 11; this.sheet(p, kind) }
    c.globalAlpha = 1
  }

  /** What is written down on site. Old walls are never true, so each size is taken more than once. */
  private survey(t: number, full: boolean) {
    const { c } = this, w = NICHE.w / 2, h = NICHE.h, u = 1 / this.px
    const step = (i: number) => clamp((t - 0.22 - i * 0.075) / 0.32), count = (v: number, k: number) => String(Math.round(v * smooth(0.2, 0.95, k)))
    this.plane = front
    // the wall, its skirting board and the edge of the niche
    this.pen(1.7); this.line([[-w, 0], [-w, h], [w, h], [w, 0]], smooth(0, 0.35, t))
    for (const s of [-1, 1]) for (const [y, weight] of [[0, 1.7], [7, 0.8]]) {
      const a = this.to(s * w, y), b = this.to(s * (w + (full ? 62 : 26)), y), g = c.createLinearGradient(...a, ...b)
      this.pen(weight); g.addColorStop(0, INK); g.addColorStop(1, 'rgb(29 74 61 / 0)'); c.strokeStyle = g
      this.line([[s * w, y], [s * (w + (full ? 62 : 26)), y]], smooth(0, 0.3, t))
    }
    // seen through the opening only
    c.save(); c.beginPath(); for (const [a, b] of [[-w, 0], [w, 0], [w, h], [-w, h]] as P2[]) c.lineTo(...this.to(a, b)); c.clip()
    this.plane = back; this.pen(0.8, [], 0.7); this.line([[-w, 0], [w, 0], [w, h]], smooth(0.05, 0.4, t))
    this.plane = side; this.line([[-D / 2 - 1, 0], [D / 2, 0]], smooth(0.05, 0.4, t))
    this.dim([-D / 2 - 1, 182], [D / 2, 182], 0, count(612, step(4)), step(4))
    if (full) this.dim([-D / 2 - 1, 32], [D / 2, 32], 0, count(610, step(4)), step(4))
    this.plane = back
    if (full) {
      const { x, y } = SOCKET, k = step(5)
      this.pen(0.8, [9, 3, 2, 3], smooth(0, 0.5, k)); this.line([[x - 12, y], [x + 12, y]]); this.line([[x, y - 12], [x, y + 12]])
      this.dim([x - 7, 0], [x - 7, y], 9, count(300, k), k)
      this.dim([x, y + 6], [w, y + 6], 10, count(590, k), k)
    }
    // the level mark on the laser line
    const m = smooth(0.35, 0.6, t), mx = full ? -58 : -52
    this.pen(1.1, [], m); this.line([[mx - 6 * u, LEVEL + 8 * u], [mx, LEVEL], [mx + 6 * u, LEVEL + 8 * u]]); this.line([[mx, LEVEL], [mx, LEVEL + 18 * u], [mx + 52 * u, LEVEL + 18 * u]])
    this.text('+1,000', mx + 5 * u, LEVEL + 22.5 * u, { align: 'left' })
    c.restore()

    this.plane = front
    const off = 26 * u
    this.dim([-w, h], [w, h], off, count(2424, step(0)), step(0))
    this.dim([-w, 0], [-w, h], off, count(2412, step(1)), step(1))
    this.dim([w, 0], [w, LEVEL], -off, count(1000, step(2)), step(2))
    this.dim([w, LEVEL], [w, h], -off, count(1410, step(2)), step(2))
    this.dim([-w, 148], [w, 148], 0, count(2420, step(2)), step(2))
    if (full) this.dim([-w, 60], [w, 60], 0, count(2426, step(3)), step(3))
  }

  private sheet(p: number, kind: Sheet) {
    const { c } = this, S = SHEET[kind], full = kind !== 'compact', u = 1 / this.px
    const out = 1 - smooth(0.465, 0.52, p), f = { l: S.l + (full ? 14 : 4), r: S.r - (full ? 6 : 4), t: S.t - (full ? 6 : 4), b: S.b + (full ? 6 : 4) }
    this.plane = front
    this.fade = smooth(0.23, 0.31, p) * out; this.pen(1); this.fill([[S.l, S.b], [S.r, S.b], [S.r, S.t], [S.l, S.t]], PAPER)
    this.fade = out
    this.pen(1.7); this.rect(f.l, f.b, f.r, f.t, smooth(0.26, 0.34, p))

    // front view, the doors taken off
    this.fade = 1 - smooth(0.48, 0.545, p)
    const k = (i: number) => smooth(0.28 + i * 0.012, 0.35 + i * 0.012, p), s2 = SHELF / 2, at = (y: number) => FOOT + y
    this.pen(1.7)
    this.rect(-HALF, 0, HALF, TOP, k(0))
    this.pen(1.2); this.line([[-IN, FOOT], [IN, FOOT]], k(1))
    for (const s of [-1, 1]) { this.line([[s * IN, 0], [s * IN, TOP]], k(1)); for (const e of [-T / 2, T / 2]) this.line([[s * BAY + e, y0], [s * BAY + e, y1]], k(2)) }
    this.line([[-IN, y0], [IN, y0]], k(2)); this.line([[-IN, y1], [IN, y1]], k(2))
    const shelf = (l: number, r: number, y: number, i: number) => { this.line([[l, at(y) - s2], [r, at(y) - s2]], k(i)); this.line([[l, at(y) + s2], [r, at(y) + s2]], k(i)) }
    SHELVES.left.forEach(y => shelf(-IN, -BAY - T / 2, y, 3))
    SHELVES.mid.forEach((y, i) => shelf(-BAY + T / 2, BAY - T / 2, y, 3 + i * 0.4))
    SHELVES.right.forEach((y, i) => shelf(BAY + T / 2, IN, y, 3 + i * 0.4))
    for (let i = 0; i < DRAWER.n; i++) {
      const b = at(i * DRAWER.step), t = b + DRAWER.h, l = BAY - GAP / 2
      if (k(4) > 0) this.fill([[-l, b], [l, b], [l, t], [-l, t]], PAPER)
      this.pen(1.2); this.rect(-l, b, l, t, k(4)); this.pen(0.8); this.rect(-15, t - 5.6, 15, t - 4.4, k(5))
    }
    this.pen(0.8); for (const y of [at(RAIL - 1), at(RAIL + 1)]) this.line([[-IN, y], [-BAY - T / 2, y]], k(5))          // hanging rail
    for (const x of [-IN, -BAY - T / 2 - 0.8]) this.rect(x, at(RAIL - 2.4), x + 0.8, at(RAIL + 2.4), k(5))
    this.socket(k(5))
    this.fade = out
    this.pen(0.8, [14, 3, 2, 3], 0.8); this.line([[0, -4], [0, TOP + 5]], k(5))

    // sizes: bays, then the whole; plinth and carcass, then the whole
    const d = (i: number) => clamp((p - 0.345 - i * 0.008) / 0.075)
    const y = (a: number, b: number, x: number): [P2, P2] => [[x, a], [x, b]], x = (a: number, b: number): [P2, P2] => [[a, 0], [b, 0]]
    const clear = (list: number[]) => { const e = [y0, ...list.flatMap(v => [at(v) - s2, at(v) + s2]), y1]; return Array.from({ length: e.length / 2 }, (_, i): P2 => [e[i * 2], e[i * 2 + 1]]) }
    this.chain([x(-IN, -BAY - T / 2), x(-BAY + T / 2, BAY - T / 2), x(BAY + T / 2, IN)], -14, d(0))
    this.chain([x(-HALF, HALF)], -27, d(2))
    this.chain(clear(SHELVES.right).map(([a, b]) => y(a, b, HALF)), kind === 'full' ? -19 : -14, d(1))
    if (!full) this.chain([y(0, TOP, -HALF)], 14, d(2))
    else {
      this.chain([y(0, FOOT, -HALF), y(FOOT, TOP, -HALF)], 14, d(1)); this.chain([y(0, TOP, -HALF)], 27, d(3))
      this.chain(clear(SHELVES.left).map(([a, b]) => y(a, b, -76)), 0, d(3))
      const { x: sx, y: sy } = SOCKET
      this.chain([[[sx, sy + 6], [IN, sy + 6]]], 8, d(3)); this.chain([[[sx + 8, y0], [sx + 8, sy]]], -11, d(3))
      this.section(p, d); if (kind === 'full') this.plan(p, d)
    }

    // the title block, signed by the client last
    const q = smooth(0.34, 0.41, p), ink = smooth(0.37, 0.42, p), sign = smooth(0.41, 0.457, p), W0 = this.words
    const cell = (s: string, a: number, b: number, size = 1, weight = 450) => { this.pen(1, [], ink); this.text(s, a, b, { align: 'left', size, weight }) }
    const pad = 7 * u
    if (kind === 'full') {
      const l = 127, r = f.r, b = f.b, t = b + 60, m = r - 46, r1 = b + 38, r2 = b + 19
      this.pen(1.7); this.line([[l, b], [l, t], [r, t]], q); this.line([[l, r1], [r, r1]], q); this.line([[m, b], [m, r1]], q)
      this.pen(0.8); this.line([[l, r2], [r, r2]], q); this.line([[l + 42, b], [l + 42, r1]], q)
      cell(W0.name, l + pad, r1 + 7.5, 1.25, 500)
      cell(W0.made, l + pad, r2 + 6.5); cell(W0.maker, l + 42 + pad, r2 + 6.5, 1, 500)
      cell(W0.client, l + pad, b + 6.5); this.signature(l + 45, b + 5, 36, sign)
      cell(W0.scale, m + pad, r2 + 6.5); cell(W0.units, m + pad, b + 6.5)
    } else {
      const t = f.b + 22, b = f.b + 7.5, [a1, a2, a3] = full ? [-22, 90, 206] : [f.l, -16, 114]
      this.pen(1.3); this.line([[f.l, t], [f.r, t]], q); for (const a of [a1, a2, a3]) if (a > f.l) this.line([[a, f.b], [a, t]], q)
      if (full) { cell(W0.name, f.l + pad, b, 1.15, 500); cell(`${W0.made}  ${W0.maker}`, a1 + pad, b); cell(W0.client, a2 + pad, b) }
      else { cell(W0.name, a1 + pad, b, 1, 500); cell(W0.client, a2 + pad, b) }
      this.signature(a3 - 46, f.b + 6, 38, sign)
      cell(full ? `${W0.scale}, ${W0.units}` : W0.units, a3 + pad, b)
    }
    c.setLineDash([])
  }

  /** The opening in the back panel, exactly where the socket was measured. */
  private socket(t: number) {
    const { x, y, cut } = SOCKET, c = cut / 2, ring = (cx: number, r: number) => Array.from({ length: 33 }, (_, i): P2 => [cx + Math.cos(i * Math.PI / 16) * r, y + Math.sin(i * Math.PI / 16) * r])
    this.pen(1.2); this.rect(x - c, y - c, x + c, y + c, t)
    this.pen(0.8); this.line(ring(x, 2.9), t)
    this.pen(0.8, [], t); for (const s of [-1, 1]) this.fill(ring(x + s, 0.5))
    this.pen(0.8, [7, 3, 2, 3], 0.8); this.line([[x - 8, y], [x + 8, y]], t); this.line([[x, y - 8], [x, y + 8]], t)
  }

  /** Cut along the axis, seen from the left, so it stands to the right of the front view. */
  private section(p: number, d: (i: number) => number) {
    const ox = 198, X = (z: number) => ox + z, k = (i: number) => smooth(0.32 + i * 0.012, 0.385 + i * 0.012, p), s2 = SHELF / 2
    this.pen(1.2); this.rect(X(-D / 2), 0, X(D / 2), TOP, k(0))
    for (let i = 0; i < DRAWER.n; i++) {
      const b = FOOT + i * DRAWER.step, m = b + DRAWER.h / 2 - 2, g = b + DRAWER.h - 5
      this.pen(0.8); this.rect(X(-22), m - DRAWER.h / 2 + 4.5, X(30), m + DRAWER.h / 2 - 4.5, k(2))
      this.pen(1); this.cut(X(30), b, X(30 + FRONT), b + DRAWER.h, k(2)); this.line([[X(30 + FRONT), g], [X(BAR), g]], k(3)); this.rect(X(BAR), g - 0.6, X(BAR + GRIP.t), g + 0.6, k(3))
    }
    this.pen(1)
    this.cut(X(-D / 2), FOOT, X(D / 2), y0, k(1)); this.cut(X(-D / 2), y1, X(D / 2), TOP, k(1)); this.cut(X(-D / 2), y0, X(-D / 2 + 1), y1, k(1))
    this.cut(X(22), 0, X(24), FOOT, k(1))
    SHELVES.mid.forEach((y, i) => this.cut(X(-D / 2 + 1), FOOT + y - s2, X(i ? 27 : 30), FOOT + y + s2, k(2)))
    const e = [y0, ...SHELVES.mid.flatMap(v => [FOOT + v - s2, FOOT + v + s2]), y1]
    this.chain(Array.from({ length: e.length / 2 }, (_, i): [P2, P2] => [[X(D / 2), e[i * 2]], [X(D / 2), e[i * 2 + 1]]]), -18, d(3))
    this.chain([[[X(-D / 2), 0], [X(D / 2), 0]]], -14, d(2))
    const m = smooth(0.35, 0.41, p), [, B] = this.words.cuts
    this.pen(1, [], m); this.text(`${B}-${B}`, ox, TOP + 6, { size: 1.15, weight: 500 })
    this.mark(0, TOP + 7, 0, 1, B, m); this.mark(0, -31, 0, -1, B, m)
  }

  /** Cut above the drawers, seen from above, so it lies under the front view. The doors show how far they swing. */
  private plan(p: number, d: (i: number) => number) {
    const oy = -58, Y = (z: number) => oy - D / 2 - z, k = (i: number) => smooth(0.33 + i * 0.012, 0.395 + i * 0.012, p)
    const box = (l: number, z0: number, r: number, z1: number, i: number) => this.cut(l, Y(z1), r, Y(z0), k(i))
    this.pen(0.8); this.rect(-HALF, Y(D / 2), HALF, Y(-D / 2), k(0))
    this.line([[-IN, Y(27)], [IN, Y(27)]], k(1)); this.rect(-BAY + GAP / 2, Y(30 + FRONT), BAY - GAP / 2, Y(30), k(1)); this.rect(-15, Y(BAR + GRIP.t), 15, Y(BAR), k(2))
    for (const x of [-12, 12]) this.line([[x, Y(30 + FRONT)], [x, Y(BAR)]], k(2))
    this.pen(1)
    for (const s of [-1, 1]) {
      const o = (a: number, b: number): P2 => s < 0 ? [-b, -a] : [a, b]
      const [a0, a1] = o(IN, HALF); box(a0, -D / 2, a1, D / 2, 0)
      const [b0, b1] = o(BAY - T / 2, BAY + T / 2); box(b0, -29, b1, 29, 1)
      const [c0, c1] = o(HALF - DOOR, HALF); box(c0, D / 2, c1, D / 2 + FRONT, 1)
    }
    box(-IN, -D / 2, IN, -D / 2 + 1, 1)
    for (const s of [-1, 1]) {
      const arc = Array.from({ length: 25 }, (_, i): P2 => { const g = (i / 24) * Math.PI / 2; return [s * (HALF - Math.cos(g) * DOOR), Y(D / 2 + FRONT) - Math.sin(g) * DOOR] })
      this.pen(0.8, [5, 3]); this.line(arc, k(3))
      this.pen(0.8); this.rect(s * HALF, Y(D / 2 + FRONT) - DOOR, s * (HALF - FRONT), Y(D / 2 + FRONT), k(3))
      const m = smooth(0.4, 0.44, p); this.pen(1, [], m); this.text('90°', s * (HALF - DOOR * 0.42), Y(D / 2 + FRONT) - DOOR * 0.42, { size: 0.95 })
    }
    this.chain([[[-HALF, Y(D / 2)], [-HALF, Y(-D / 2)]]], 14, d(3))
    const m = smooth(0.36, 0.42, p), [A] = this.words.cuts
    this.pen(1, [], m); this.text(`${A}-${A}`, 0, oy + 5.5, { size: 1.15, weight: 500 })
    this.mark(-HALF - 4, 165, -1, 0, A, m); this.mark(HALF + 26, 165, 1, 0, A, m)
  }

  /** The two ends of a cutting plane: a heavy stroke, an arrow the way you look, a letter. */
  private mark(a: number, b: number, dx: number, dy: number, letter: string, t: number) {
    if (t <= 0) return
    const u = 1 / this.px, n = 9 * u, look: P2 = dy ? [1, 0] : [0, -1]
    const e: P2 = [a + dx * n, b + dy * n], tip: P2 = [e[0] + look[0] * 13 * u, e[1] + look[1] * 13 * u], w: P2 = [look[1], look[0]]
    this.pen(2.2, [], t); this.line([[a, b], e])
    this.pen(0.8, [], t); this.line([e, tip])
    this.fill([tip, [tip[0] - look[0] * 7 * u + w[0] * 2 * u, tip[1] - look[1] * 7 * u + w[1] * 2 * u], [tip[0] - look[0] * 7 * u - w[0] * 2 * u, tip[1] - look[1] * 7 * u - w[1] * 2 * u]])
    const [ta, tb] = dy ? [e[0] - 8 * u, e[1] - 6 * u] : [e[0], e[1] + 4 * u]
    this.text(letter, ta, tb, { weight: 500 })
  }

  private signature(a: number, b: number, w: number, t: number) {
    if (t <= 0) return
    // one stroke of a pen, in a box 100 wide
    const way: P2[] = [[0, 6], [10, 26], [17, 34], [16, 14], [12, -4], [20, 10], [30, 18], [33, 8], [39, 17], [45, 7], [52, 18], [58, 8], [66, 16], [74, 9], [86, 14], [100, 17]]
    const pts: P2[] = []
    for (let i = 0; i < way.length - 1; i++) {
      const g = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(way.length - 1, i + 2)]]
      for (let j = 0; j < 8; j++) {
        const s = j / 8, e = [0, 1].map(n => 0.5 * (2 * g[1][n] + (g[2][n] - g[0][n]) * s + (2 * g[0][n] - 5 * g[1][n] + 4 * g[2][n] - g[3][n]) * s * s + (3 * g[1][n] - g[0][n] - 3 * g[2][n] + g[3][n]) * s ** 3))
        pts.push([a + (e[0] * w) / 100, b + (e[1] * w) / 100])
      }
    }
    this.pen(1.4); this.c.lineJoin = this.c.lineCap = 'round'; this.line(pts, t)
  }
}
