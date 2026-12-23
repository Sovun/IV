// The process, shown on one wardrobe. A single number drives it, 0 to 1:
//   up to 0.19 surveyed, 0.46 drawn (three views on a sheet), 0.72 made (boards), 1 hung (fronts, light)
// The picture is whole at each of those stops, so the scroll only ever rests on one of them.
// The survey and the sheet are inked by drafting.ts over this scene, through the same camera.
// Units are centimetres.
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, EdgesGeometry, Group,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Scene,
  ShadowMaterial, Shape, ShapeGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { Drafting, type Words } from './drafting'
import { clamp, lerp, smooth, softClose } from './ease'
import { board, contactTexture, FinishKit, mesh, plane } from './kit'
import { BAY, D, DOOR, DRAWER, FOOT, FRONT, H, LEVEL, NICHE, SHEET, SHELF, SHELVES, SOCKET, T, W, type Sheet } from './wardrobe'

/** Soft shade where a wall of the niche meets its neighbours: left, right, top, bottom of the plane. */
function corners(l: number, r: number, t: number, b: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128)
  for (const [on, x0, y0, x1, y1] of [[l, 0, 0, 70, 0], [r, 128, 0, 58, 0], [t, 0, 0, 0, 70], [b, 0, 128, 0, 58]]) {
    if (!on) continue
    const f = g.createLinearGradient(x0, y0, x1, y1)
    f.addColorStop(0, `rgb(74 82 70 / ${0.3 * on})`); f.addColorStop(0.4, `rgb(74 82 70 / ${0.09 * on})`); f.addColorStop(1, 'rgb(74 82 70 / 0)')
    g.fillStyle = f; g.fillRect(0, 0, 128, 128)
  }
  const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; return m
}

/** The same soft shade as a transparent layer, for the back of a compartment. */
function hollow() {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!, px = g.createImageData(64, 64)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const near = (d: number, reach: number) => Math.max(0, 1 - d / reach) ** 2
    const a = 0.5 * near(y, 44) + 0.34 * near(x, 26) + 0.2 * near(63 - x, 26) + 0.14 * near(63 - y, 18)
    px.data.set([44, 32, 20, 255 * Math.min(0.62, a)], (y * 64 + x) * 4)
  }
  g.putImageData(px, 0, 0)
  const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; return m
}
/** A plain wall that gives way to the page towards its edges. */
function plaster() {
  const w = 1024, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')!, px = g.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = smooth(0.4, 0.82, 1 - Math.abs((2 * x) / w - 1)) * smooth(0, 0.6, y / h)
    px.data.set([244, 245, 241, a > 0 ? 255 * a + (Math.random() - 0.5) * 12 : 0], (y * w + x) * 4)       // a little grain, or the fade shows its steps
  }
  g.putImageData(px, 0, 0)
  const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; return m
}

interface View { az: number; el: number; span: number; fov: number; y: number; x: number; z: number }

export const STOPS = [0.19, 0.46, 0.72, 1]

export class BuildScene {
  readonly renderer: WebGLRenderer
  readonly kit: FinishKit
  private scene = new Scene()
  private camera = new PerspectiveCamera(24, 1, 10, 4000)
  private boards: { m: Mesh; at: [number, number, number]; from: [number, number, number]; order: number }[] = []
  private fronts: { g: Group; dir: number; slide: boolean; home: [number, number, number]; order: number }[] = []
  private lines: LineSegments
  private lineMat = new LineBasicMaterial({ color: '#1D4A3D', transparent: true })
  private site = new Group()            // what stands in the niche while it is measured
  private niche = new Group()           // the alcove itself: it hides the sides, so it is gone once the piece is made
  private hall = new Group()            // the wall and the shade the finished piece stands against
  private plaster = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private contact = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private hollow = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private ends: { m: Mesh; dir: number }[] = []       // the veneered end panels
  private laser = new MeshBasicMaterial({ color: '#17a86b', transparent: true, depthWrite: false })
  private haze = new MeshBasicMaterial({ color: '#17a86b', transparent: true, depthWrite: false })
  private sheet: Sheet = 'full'
  private draft: Drafting
  private lamp = new MeshBasicMaterial({ color: '#fff1d0', transparent: true, opacity: 0 })
  private sun = new DirectionalLight(0xffffff, 2.3)
  private steel = new MeshStandardMaterial({ color: '#22231f', roughness: 0.5, metalness: 0.2 })
  private shade = new ShadowMaterial({ opacity: 0.17, color: new Color('#23261f') })
  private view = { w: 1, h: 1, vw: 1, vh: 1 }
  private flat = 0                       // 1 while the sheet is up: seen square on, and still
  private sway = 0
  private px = 1                         // screen pixels in a centimetre
  p = 0
  dirty = true

  constructor(canvas: HTMLCanvasElement, paper: HTMLCanvasElement, words: Words, small: boolean) {
    this.draft = new Drafting(paper, words)
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.kit = new FinishKit(this.renderer, 0.3)

    this.scene.add(new AmbientLight(0xf4f6ff, 1.9), this.sun)
    this.sun.position.set(-260, 420, 420)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.setScalar(small ? 2048 : 4096)
    this.sun.shadow.radius = 8
    this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.6
    const s = this.sun.shadow.camera
    s.left = -260; s.right = 260; s.top = 260; s.bottom = -220; s.near = 50; s.far = 1200
    s.updateProjectionMatrix()

    const floor = mesh(plane(1400, 1400), this.shade, false, true)
    floor.rotation.x = -Math.PI / 2
    this.scene.add(floor)

    // the room: a wall with an alcove in it. The wall itself is the page's own colour and only catches shadows.
    // It is drawn first into depth alone, so whatever stands inside the alcove is hidden by it.
    const { w: ow, h: oh } = NICHE
    const outline = new Shape([[-900, 0], [-ow / 2, 0], [-ow / 2, oh], [ow / 2, oh], [ow / 2, 0], [900, 0], [900, 900], [-900, 900]].map(([x, y]) => new Vector2(x, y)))
    const hide = mesh(new ShapeGeometry(outline), new MeshBasicMaterial({ colorWrite: false })), wall = mesh(new ShapeGeometry(outline), this.shade, true, true)
    hide.renderOrder = -2
    for (const m of [hide, wall]) { m.position.z = D / 2 - 0.6; this.niche.add(m) }
    const inner = (w: number, h: number, at: [number, number, number], rx: number, ry: number, color: string, shade: [number, number, number, number]) => {
      const m = mesh(plane(w, h), new MeshStandardMaterial({ color, map: corners(...shade), roughness: 1, transparent: true }), false, true)
      m.position.set(...at); m.rotation.set(rx, ry, 0); this.niche.add(m)
    }
    this.scene.add(this.niche)
    const back = -D / 2 - 1, mid = -0.6, deep = D + 1
    inner(ow, oh, [0, oh / 2, back], 0, 0, '#dcdfd6', [1, 1, 0.7, 0.8])
    inner(deep, oh, [-ow / 2 - 0.4, oh / 2, mid], 0, Math.PI / 2, '#ced2c7', [0, 1, 0.5, 0.6])
    inner(deep, oh, [ow / 2 + 0.4, oh / 2, mid], 0, -Math.PI / 2, '#ced2c7', [1, 0, 0.5, 0.6])
    inner(ow + 1, deep, [0, oh + 0.4, mid], Math.PI / 2, 0, '#b9beb2', [0.6, 0.6, 0, 1])
    inner(ow, deep, [0, 0.1, mid], -Math.PI / 2, 0, '#d3d5cb', [0.7, 0.7, 1, 0])
    this.survey(back, mid, deep)

    // a wall behind the finished piece, its shadow on it, and the dark line where furniture meets the floor
    this.plaster.map = plaster(); this.contact.map = contactTexture(); this.hollow.map = hollow()
    const behind = mesh(plane(1100, 460), this.plaster), cast = mesh(plane(1100, 460), this.shade, false, true), foot = mesh(plane(W + 46, D + 34), this.contact)
    behind.position.set(0, 230, back - 0.6); cast.position.set(0, 230, back - 0.4)
    behind.renderOrder = -1
    foot.rotation.x = -Math.PI / 2; foot.position.set(2, 0.2, 12)
    this.hall.add(behind, cast, foot); this.scene.add(this.hall)

    const segs: { g: BufferGeometry; x: number; y: number; z: number }[] = []
    const put = (w: number, h: number, t: number, at: [number, number, number], from: [number, number, number], order: number) => {
      const mat = new MeshStandardMaterial({ color: '#dcc8ab', roughness: 0.75, transparent: true })
      const m = mesh(board(w, h, t, at[0], at[1], 0.3), mat, true, true)
      this.scene.add(m)
      this.boards.push({ m, at, from, order })
      segs.push({ g: new EdgesGeometry(board(w, h, t, 0, 0, 0)), x: at[0], y: at[1], z: at[2] })
    }
    const y0 = FOOT, yc = y0 + H / 2, bay = BAY
    put(W, T, D, [0, y0 + T / 2, 0], [0, 0, 110], 0)
    put(W - 4, FOOT, 2, [0, FOOT / 2, D / 2 - 7], [0, 0, 110], 0.2)
    put(T, H, D, [-W / 2 + T / 2, yc, 0], [0, 0, 110], 1)
    put(T, H, D, [W / 2 - T / 2, yc, 0], [0, 0, 110], 1.4)
    put(W - 2 * T, H - 2 * T, 1, [0, yc, -D / 2 + 0.6], [0, 0, 140], 2)
    put(T, H - 2 * T, D - 0.4, [-bay, yc, 0], [0, 0, 110], 2.8)
    put(T, H - 2 * T, D - 0.4, [bay, yc, 0], [0, 0, 110], 3.2)
    put(W, T, D, [0, y0 + H - T / 2, 0], [0, 0, 110], 4)
    const sh = (x: number, w: number, y: number, o: number) => put(w, SHELF, D - 6, [x, y0 + y, 0], [0, 0, 130], o)
    const sw = W / 2 - bay - T, sx = bay + sw / 2 + T / 2
    ;SHELVES.mid.forEach((y, i) => sh(0, bay * 2 - T, y, 4.4 + i * 0.35))
    ;SHELVES.left.forEach((y) => sh(-sx, sw, y, 5.4))
    ;SHELVES.right.forEach((y, i) => sh(sx, sw, y, 5.2 + i * 0.3))

    put(sw, 2, 3, [-sx, y0 + 177, 0], [0, 0, 130], 5.8)                                       // hanging rail
    this.boards[this.boards.length - 1].m.material = new MeshStandardMaterial({ color: '#2b2c28', roughness: 0.45, metalness: 0.3 })

    // shade in the depth of every compartment
    const bays: [number, number, number[]][] = [[-sx, sw, SHELVES.left], [0, bay * 2 - T, [DRAWER.from + DRAWER.n * DRAWER.step, ...SHELVES.mid]], [sx, sw, SHELVES.right]]
    for (const [x, w, shelves] of bays) {
      const at = [T, ...shelves, H - T]
      for (let i = 1; i < at.length; i++) {
        const m = mesh(plane(w, at[i] - at[i - 1] - SHELF), this.hollow); m.position.set(x, y0 + (at[i] + at[i - 1]) / 2, -D / 2 + 1.4); this.hall.add(m)
      }
    }
    // the ends of the carcass wear the same veneer as the fronts
    for (const dir of [-1, 1]) {
      const m = mesh(board(0.6, H, D, dir * (W / 2 + 0.3), yc, 0.1), this.kit.material, true, true)
      m.position.set(dir * (W / 2 + 0.3), yc, 0); this.scene.add(m); this.ends.push({ m, dir })
    }

    // fronts: two doors on hinges, three drawers on runners
    const dw = DOOR
    const door = (left: boolean) => {
      const g = new Group(), hx = left ? -W / 2 : W / 2, cx = left ? hx + dw / 2 : hx - dw / 2
      g.position.set(hx, yc, D / 2)
      const m = mesh(board(dw, H - 0.6, FRONT, cx, yc, 0.35), this.kit.material, true, true); m.position.set(cx - hx, 0, 1.2); g.add(m)
      const b = mesh(board(1.2, 84, 2, 0, 0, 0.3), this.steel, true); b.position.set(left ? dw - 4 : -dw + 4, 0, 3.4); g.add(b)
      this.scene.add(g)
      this.fronts.push({ g, dir: left ? -1 : 1, slide: false, home: [hx, yc, D / 2], order: left ? 0 : 0.6 })
      segs.push({ g: new EdgesGeometry(board(dw, H - 0.6, FRONT, 0, 0, 0)), x: cx, y: yc, z: D / 2 + 1.2 })
    }
    door(true); door(false)
    for (let i = 0; i < DRAWER.n; i++) {
      const g = new Group(), h = DRAWER.h, y = y0 + DRAWER.from + h / 2 + i * DRAWER.step, w = bay * 2 - 0.6
      g.position.set(0, y, D / 2)
      const f = mesh(board(w, h, FRONT, 0, y, 0.35), this.kit.material, true, true); f.position.z = 1.2; g.add(f)
      const box = mesh(board(w - 8, h - 9, D - 8, 0, 0, 0.3), (this.boards[0].m.material as MeshStandardMaterial).clone(), true, true); box.position.set(0, -2, -(D - 8) / 2); g.add(box)
      const b = mesh(board(30, 1.2, 2, 0, 0, 0.3), this.steel, true); b.position.set(0, h / 2 - 5, 3.4); g.add(b)
      this.scene.add(g)
      this.fronts.push({ g, dir: 0, slide: true, home: [0, y, D / 2], order: 1 + i * 0.35 })
      segs.push({ g: new EdgesGeometry(board(w, h, FRONT, 0, 0, 0)), x: 0, y, z: D / 2 + 1.2 })
    }
    const led = mesh(plane(bay * 2 - T, 1.2), this.lamp); led.position.set(0, y0 + H - T - 0.8, D / 2 - 6); this.scene.add(led)

    // every edge of the piece: what the front view turns into when the camera leaves the sheet
    const pts: number[] = []
    for (const s of segs) {
      const q = s.g.attributes.position
      for (let i = 0; i < q.count; i++) pts.push(q.getX(i) + s.x, q.getY(i) + s.y, q.getZ(i) + s.z)
      s.g.dispose()
    }
    const lg = new BufferGeometry(); lg.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3))
    this.lines = new LineSegments(lg, this.lineMat); this.lines.frustumCulled = false
    this.lines.position.y = 0.4                  // clear of the floor they stand on
    this.scene.add(this.lines)
    this.update()
  }

  /** A cross-line laser on its tripod, the two lines it throws on the walls, and the socket that must not end up behind a shelf. */
  private survey(back: number, mid: number, deep: number) {
    const lx = -24, { w, h } = NICHE, add = (m: Mesh, x: number, y: number, z: number, to = this.site) => { m.position.set(x, y, z); to.add(m); return m }
    const beam = (len: number, up: boolean, at: [number, number, number], rx = 0, ry = 0) => {
      for (const [t, mat] of [[0.75, this.laser], [2.4, this.haze], [5, this.haze]] as const) {
        const m = add(mesh(up ? plane(t, len) : plane(len, t), mat), ...at); m.rotation.set(rx, ry, 0); m.renderOrder = 1
      }
    }
    beam(w, false, [0, LEVEL, back + 0.35]); beam(deep, false, [w / 2 - 0.1, LEVEL, mid], 0, -Math.PI / 2)
    beam(h, true, [lx, h / 2, back + 0.4]); beam(deep, true, [lx, 0.6, mid], -Math.PI / 2)

    const rod = (a: Vector3, b: Vector3, r: number) => {
      const m = add(mesh(new CylinderGeometry(r, r * 0.8, a.distanceTo(b), 10), this.steel, true), 0, 0, 0)
      m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), a.clone().sub(b).normalize())
    }
    const top = new Vector3(lx, 88, 4)
    for (let i = 0; i < 3; i++) { const g = 0.5 + (i * Math.PI * 2) / 3; rod(top, new Vector3(lx + Math.sin(g) * 21, 0.6, 4 + Math.cos(g) * 21), 0.8) }
    rod(new Vector3(lx, 95, 4), new Vector3(lx, 70, 4), 1)
    add(mesh(board(9, 12, 8, 0, 0, 1.4), this.steel, true), lx, LEVEL, 4)
    add(mesh(board(9.4, 3.2, 8.4, 0, 0, 0.8), new MeshStandardMaterial({ color: '#ffd000', roughness: 0.6 })), lx, LEVEL - 3.4, 4)
    this.scene.add(this.site)

    const face = new MeshStandardMaterial({ color: '#fbfbf8', roughness: 0.5 }), hole = new MeshStandardMaterial({ color: '#8d9288', roughness: 0.8 })
    const s = new Group(); s.position.set(SOCKET.x, SOCKET.y, back + 0.6); this.scene.add(s)
    add(mesh(board(8.4, 8.4, 1, 0, 0, 0.4), face, false, true), 0, 0, 0, s)
    const ring = add(mesh(new CylinderGeometry(2.7, 2.7, 0.5, 28), hole), 0, 0, 0.4, s); ring.rotation.x = Math.PI / 2
  }

  /** Canvas size, then the box inside it that the piece is framed for. */
  size(w: number, h: number, x: number, y: number, vw: number, vh: number) {
    this.renderer.setSize(w, h, false)
    this.view = { w, h, vw, vh }
    // three views while their figures stay readable, fewer when the window is low or narrow
    this.sheet = vw < 600 ? 'compact' : vh / (SHEET.full.t - SHEET.full.b) > 1.42 ? 'full' : 'wide'
    this.draft.size(w, h)
    this.camera.aspect = vw / vh
    this.camera.setViewOffset(vw, vh, -x, -y, w, h)
    this.dirty = true
  }
  /** Compiles and uploads everything ahead of time, so the first look costs no pause in the scroll. */
  async warm() {
    await this.renderer.compileAsync(this.scene, this.camera)
    this.set(0.8); this.render()
  }
  set(p: number) { if (p !== this.p) { this.p = p; this.dirty = true } }
  /** A slow drift of the eye, so the piece keeps its depth. A sheet of paper does not drift. */
  drift(s: number) {
    s *= 1 - this.flat
    if (Math.abs(s - this.sway) > 0.0004) { this.sway = s; this.dirty = true }
  }

  private update() {
    const p = this.p
    const ar = this.view.vw / this.view.vh, S = SHEET[this.sheet], pad = this.sheet === 'compact' ? 8 : 20
    // the eye: on site from the left, square on to the sheet through a very long lens, then round the piece as it is made
    const room = { span: Math.max(300, 318 / ar), fov: 24, x: 0, y: 124, z: 0 }, piece = { span: Math.max(304, 312 / ar), fov: 27, x: 6, y: 116, z: 0 }
    const sheet = { az: 0, el: 0, span: Math.max(S.t - S.b + pad, (S.r - S.l + pad) / ar), fov: 2.5, x: (S.l + S.r) / 2, y: (S.t + S.b) / 2, z: D / 2 }
    const stops: [number, number, View][] = [
      [0, 0, { az: -0.66, el: 0.2, ...room }], [0, 0.19, { az: -0.5, el: 0.15, ...room }], [0.19, 0.33, sheet],
      [0.465, 0.69, { az: 0.42, el: 0.2, ...piece }], [0.72, 1, { az: 0.66, el: 0.2, ...piece }],
    ]
    let v = stops[0][2]
    for (const [from, to, next] of stops.slice(1)) {
      const k = smooth(from, to, p)
      if (k > 0) v = Object.fromEntries(Object.entries(next).map(([n, x]) => [n, lerp(v[n as keyof View], x, k)])) as unknown as View
    }
    this.flat = smooth(0.19, 0.33, p) * (1 - smooth(0.465, 0.69, p))
    const az = v.az + this.sway * (1 - this.flat), dist = v.span / 2 / Math.tan((v.fov * Math.PI) / 360), { camera } = this
    camera.fov = v.fov; camera.near = Math.max(10, dist - 560); camera.far = dist + 1700
    camera.position.set(v.x + Math.sin(az) * Math.cos(v.el) * dist, v.y + Math.sin(v.el) * dist, v.z + Math.cos(az) * Math.cos(v.el) * dist)
    camera.lookAt(v.x, v.y, v.z); camera.updateProjectionMatrix()
    this.px = this.view.vh / v.span

    this.site.visible = p < 0.32
    this.niche.visible = p < 0.4; this.hall.visible = !this.niche.visible             // changed behind the sheet
    this.plaster.opacity = smooth(0.46, 0.62, p); this.contact.opacity = smooth(0.52, 0.6, p); this.hollow.opacity = smooth(0.6, 0.7, p)
    for (const { m, dir } of this.ends) {
      const e = 1 - Math.pow(1 - clamp((p - 0.725) / 0.08), 3)
      m.visible = p > 0.725; m.position.x = dir * (W / 2 + 0.3 + 34 * (1 - e))
    }
    const lit = smooth(0.02, 0.07, p); this.laser.opacity = lit * 0.95; this.haze.opacity = lit * 0.09
    this.lineMat.opacity = 0.75 * smooth(0.46, 0.49, p) * (1 - smooth(0.58, 0.7, p))
    this.lines.visible = p > 0.46 && p < 0.7

    for (const b of this.boards) {
      const t0 = 0.5 + (b.order / 7) * 0.12, t = clamp((p - t0) / 0.11), e = 1 - Math.pow(1 - t, 3)
      b.m.position.set(b.at[0] + b.from[0] * (1 - e), b.at[1] + b.from[1] * (1 - e), b.at[2] + b.from[2] * (1 - e))
      const mat = b.m.material as MeshStandardMaterial
      mat.opacity = clamp(t * 2.2); mat.transparent = t < 0.5
      b.m.visible = t > 0
      b.m.castShadow = t > 0.4
    }
    for (const f of this.fronts) {
      const t0 = 0.72 + f.order * 0.045
      const come = 1 - Math.pow(1 - clamp((p - t0) / 0.07), 3)
      const shut = softClose(clamp((p - t0 - 0.05) / 0.13))
      f.g.visible = p > t0
      if (f.slide) f.g.position.set(f.home[0], f.home[1], f.home[2] + lerp(lerp(120, 44, come), 0, shut))
      else { f.g.position.set(f.home[0] + f.dir * lerp(24, 0, come), f.home[1], f.home[2] + lerp(40, 0, come)); f.g.rotation.y = f.dir * 1.45 * (1 - shut) }
    }
    this.lamp.opacity = smooth(0.94, 0.99, p)
  }

  render() {
    if (!this.dirty) return
    this.dirty = false
    this.update()
    this.renderer.render(this.scene, this.camera)
    const v = new Vector3(), { w, h } = this.view
    this.draft.draw(this.p, (x, y, z) => { v.set(x, y, z).project(this.camera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h] }, this.px, this.sheet)
  }

  dispose() {
    this.scene.traverse(o => {
      if (!(o instanceof Mesh || o instanceof LineSegments)) return
      o.geometry.dispose()
      for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose() }
    })
    this.kit.dispose()
    this.renderer.dispose()
  }
}
