// The process, shown on one wardrobe. A single number drives it, 0 to 1:
//   up to 0.19 surveyed, 0.46 drawn (three views on a sheet), 0.72 made (boards), 1 hung (fronts, light)
// The picture is whole at each of those stops, so the scroll only ever rests on one of them.
// The survey and the sheet are inked by drafting.ts over this scene, through the same camera.
// Units are centimetres.
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, EdgesGeometry, ExtrudeGeometry, FrontSide, Group,
  LatheGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PCFShadowMap, PerspectiveCamera, PointLight, Scene,
  ShadowMaterial, Shape, ShapeGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { Drafting, type Words } from './drafting'
import { clamp, lerp, smooth, softClose } from './ease'
import { board, contactTexture, FinishKit, mesh, plane } from './kit'
import { BAY, D, DOOR, DRAWER, FOOT, FRONT, GAP, GRIP, H, LEVEL, NICHE, RAIL, SHEET, SHELF, SHELVES, SOCKET, T, VENEER_SHEET, W, type Sheet } from './wardrobe'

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

/** The same soft shade as a transparent layer, for the walls of a compartment. */
function hollow(l: number, r: number, t: number, b: number) {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!, px = g.createImageData(64, 64)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const near = (d: number, reach: number) => Math.max(0, 1 - d / reach) ** 2
    const a = t * near(y, 44) + l * near(x, 26) + r * near(63 - x, 26) + b * near(63 - y, 18)
    px.data.set([44, 32, 20, 255 * Math.min(0.62, a) * (l ? 1 : smooth(0, 22, x))], (y * 64 + x) * 4)          // a side wall is open to the light at its front
  }
  g.putImageData(px, 0, 0)
  const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; return m
}
/** The skirting board that was there when the niche was measured; it fades out with the wall. */
function skirting() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 32
  const g = c.getContext('2d')!, px = g.createImageData(1024, 32)
  for (let y = 0; y < 32; y++) for (let x = 0; x < 1024; x++) px.data.set([...(y < 3 ? [206, 210, 202] : [249, 250, 247]), 255 * smooth(0.4, 0.82, 1 - Math.abs(x / 512 - 1))], (y * 1024 + x) * 4)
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

type P3 = [number, number, number]
const VENEER = 0.3
interface View { az: number; el: number; span: number; fov: number; y: number; x: number; z: number }

export const STOPS = [0.19, 0.46, 0.72, 1]

export class BuildScene {
  readonly renderer: WebGLRenderer
  readonly kit: FinishKit
  private scene = new Scene()
  private camera = new PerspectiveCamera(24, 1, 10, 4000)
  private boards: { m: Mesh; at: P3; from: P3; order: number }[] = []
  private fronts: { g: Group; dir: number; slide: boolean; home: P3; order: number }[] = []
  private lines: LineSegments
  private lineMat = new LineBasicMaterial({ color: '#1D4A3D', transparent: true })
  private site = new Group()            // what stands in the niche while it is measured
  private niche = new Group()           // the alcove itself: it hides the sides, so it is gone once the piece is made
  private hall = new Group()            // the wall and the shade the finished piece stands against
  private plaster = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private contact = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private skirt = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private hollow = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private flank = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private skins: { m: Mesh; at: P3; from: P3 }[] = []       // the veneer on the ends, the top and the plinth
  private laser = new MeshBasicMaterial({ color: '#17a86b', transparent: true, depthWrite: false })
  private haze = new MeshBasicMaterial({ color: '#17a86b', transparent: true, depthWrite: false })
  private sheet: Sheet = 'full'
  private draft: Drafting
  private lamp = new MeshBasicMaterial({ color: '#fff1d0', transparent: true, opacity: 0 })
  private glow = new PointLight('#ffdca6', 0, 170)
  private sun = new DirectionalLight(0xffffff, 2.3)
  private steel = new MeshStandardMaterial({ color: '#22231f', roughness: 0.5, metalness: 0.2, shadowSide: FrontSide })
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
    this.kit = new FinishKit(this.renderer, 1, VENEER_SHEET)
    this.kit.material.shadowSide = FrontSide          // shadows start at the lit face, or light leaks in along every joint

    this.scene.add(new AmbientLight(0xf4f6ff, 1.9), this.sun)
    this.sun.position.set(-260, 420, 420)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.setScalar(small ? 2048 : 4096)
    this.sun.shadow.radius = 8
    this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.6
    const s = this.sun.shadow.camera
    s.left = -170; s.right = 220; s.top = 255; s.bottom = -150; s.near = 50; s.far = 1200
    s.updateProjectionMatrix()

    const back = -D / 2 - 1, mid = -0.6, deep = D + 1
    const floor = mesh(plane(1400, 1400), this.shade, false, true)          // it ends at the wall, or its shadow shows through
    floor.rotation.x = -Math.PI / 2; floor.position.z = back - 0.4 + 700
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
    const up = oh + 0.4                                 // the walls meet the ceiling and each other, or the page shows through
    inner(ow + 0.8, up, [0, up / 2, back], 0, 0, '#dcdfd6', [1, 1, 0.7, 0.8])
    inner(deep, up, [-ow / 2 - 0.4, up / 2, mid], 0, Math.PI / 2, '#ced2c7', [0, 1, 0.5, 0.6])
    inner(deep, up, [ow / 2 + 0.4, up / 2, mid], 0, -Math.PI / 2, '#ced2c7', [1, 0, 0.5, 0.6])
    inner(ow + 1, deep, [0, up, mid], Math.PI / 2, 0, '#b9beb2', [0.6, 0.6, 0, 1])
    inner(ow, deep, [0, 0.1, mid], -Math.PI / 2, 0, '#d3d5cb', [0.7, 0.7, 1, 0])
    this.survey(back, mid, deep)

    // a wall behind the finished piece, its shadow on it, and the dark line where furniture meets the floor
    this.plaster.map = plaster(); this.skirt.map = skirting(); this.contact.map = contactTexture()
    this.hollow.map = hollow(0.34, 0.2, 0.5, 0.14); this.flank.map = hollow(0, 0.44, 0.4, 0.2)
    const behind = mesh(plane(1100, 460), this.plaster), cast = mesh(plane(1100, 460), this.shade, false, true), skirt = mesh(plane(1100, 7), this.skirt), foot = mesh(plane(W + 46, D + 34), this.contact)
    behind.position.set(0, 230, back - 0.6); cast.position.set(0, 230, back - 0.4)
    skirt.position.set(0, 3.5, back - 0.5); behind.renderOrder = -2; skirt.renderOrder = -1
    foot.rotation.x = -Math.PI / 2; foot.position.set(2, 0.2, 12)
    this.hall.add(behind, skirt, cast, foot); this.scene.add(this.hall)

    const segs: { g: BufferGeometry; x: number; y: number; z: number }[] = []
    const maple = () => new MeshStandardMaterial({ color: '#dcc8ab', roughness: 0.75, transparent: true, shadowSide: FrontSide })
    const part = (g: BufferGeometry, mat: MeshStandardMaterial, at: P3, from: P3, order: number, edges?: BufferGeometry) => {
      const m = mesh(g, mat, true, true)
      this.scene.add(m); this.boards.push({ m, at, from, order })
      if (edges) segs.push({ g: new EdgesGeometry(edges), x: at[0], y: at[1], z: at[2] })
    }
    const put = (w: number, h: number, t: number, at: P3, from: P3, order: number) => part(board(w, h, t, at[0], at[1], 0.3), maple(), at, from, order, board(w, h, t, 0, 0, 0))
    // the ends stand on the floor, everything else is let into them
    const y0 = FOOT, yc = y0 + H / 2, top = y0 + H, bay = BAY, IN = W / 2 - T, into = 0.6
    put(T, top, D, [-W / 2 + T / 2, top / 2, 0], [-46, 0, 60], 0)
    put(T, top, D, [W / 2 - T / 2, top / 2, 0], [46, 0, 60], 0.4)
    put(2 * (IN + into), T, D - 0.2, [0, y0 + T / 2, 0], [0, 0, 110], 1)
    put(2 * (IN + into), FOOT, 2, [0, FOOT / 2, D / 2 - 7], [0, 0, 110], 1.4)
    put(2 * (IN + into), T, D - 0.2, [0, top - T / 2, 0], [0, 60, 0], 4)
    for (const s of [-1, 1]) put(T, H - 2 * T + 2 * into, D - 0.4, [s * bay, yc, 0], [0, 0, 110], 3 + s * 0.2)

    // the back panel, with its opening for the socket; it slides down in its groove before the top goes on
    const bw = IN + into, bh = H / 2 - T + into, cut = SOCKET.cut / 2, hx = SOCKET.x, hy = SOCKET.y - yc
    const sheet = new Shape([[-bw, -bh], [bw, -bh], [bw, bh], [-bw, bh]].map(([x, y]) => new Vector2(x, y)))
    sheet.holes.push(new Path([[-cut, -cut], [-cut, cut], [cut, cut], [cut, -cut]].map(([x, y]) => new Vector2(hx + x, hy + y))))
    const panel = new ExtrudeGeometry(sheet, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
    part(panel, maple(), [0, yc, -D / 2 + 0.6], [0, 90, 0], 2, panel)
    part(plane(cut * 2, cut * 2), new MeshStandardMaterial({ color: '#40382d', transparent: true }), [hx, SOCKET.y, -D / 2 - 0.2], [0, 90, 0], 2)

    // shelves, from the back panel to just behind the fronts; the one over the drawers comes out to the front
    const bays: { x: number; w: number; shelves: number[]; order: number }[] = [
      { x: 0, w: bay * 2 - T, shelves: SHELVES.mid, order: 4.4 }, { x: -(IN + bay + T / 2) / 2, w: IN - bay - T / 2, shelves: SHELVES.left, order: 5.4 },
      { x: (IN + bay + T / 2) / 2, w: IN - bay - T / 2, shelves: SHELVES.right, order: 5.2 },
    ]
    const rear = -D / 2 + 1.1
    for (const { x, w, shelves, order } of bays) {
      shelves.forEach((y, i) => { const z = !x && !i ? D / 2 - 0.1 : D / 2 - 3; put(w + 2 * into, SHELF, z - rear, [x, y0 + y, (z + rear) / 2], [0, 0, 130], order + i * 0.32) })
      // shade in the depth of every compartment: on its back, and on the side turned to the eye
      const at = [T, ...shelves.flatMap(y => [y - SHELF / 2, y + SHELF / 2]), H - T]
      for (let i = 0; i < at.length; i += 2) {
        const h = at[i + 1] - at[i], y = y0 + (at[i + 1] + at[i]) / 2, depth = D - 1.5, m = mesh(plane(w, h), this.hollow), s = mesh(plane(depth, h), this.flank)
        m.position.set(x, y, rear + 0.1); s.position.set(x - w / 2 + 0.05, y, rear + depth / 2); s.rotation.y = Math.PI / 2; this.hall.add(m, s)
      }
    }
    // the hanging rail in its two sockets
    const { x: rx, w: rw } = bays[1], e = rw / 2, steel = new MeshStandardMaterial({ color: '#2b2c28', roughness: 0.45, metalness: 0.3, transparent: true, shadowSide: FrontSide })
    const rod = new LatheGeometry([[0, -e], [2.4, -e], [2.4, 0.8 - e], [1, 0.8 - e], [1, e - 0.8], [2.4, e - 0.8], [2.4, e], [0, e]].map(([x, y]) => new Vector2(x, y)), 20).rotateZ(Math.PI / 2)
    part(rod, steel, [rx, y0 + RAIL, 0], [0, 0, 130], 5.8, board(rw, 2, 2, 0, 0, 0))

    // what is seen of the carcass wears the same veneer as the fronts: both ends, the top, the plinth
    const skin = (w: number, h: number, t: number, at: P3, from: P3, lying = false, cut = at[0]) => {
      const m = mesh(board(w, h, t, cut, at[1], 0.1, lying), this.kit.material, true, true); this.scene.add(m); this.skins.push({ m, at, from })
    }
    for (const s of [-1, 1]) skin(VENEER, top, D, [s * (W + VENEER) / 2, top / 2, 0], [s * 34, 0, 0], false, 0)   // cut from the middle of the sheet, which the open shelves leave over
    skin(W + 2 * VENEER, VENEER, D, [0, top + VENEER / 2, 0], [0, 30, 0], true)
    for (const s of [-1, 1]) skin(T + 0.1, FOOT, 6.1, [s * (W - T) / 2, FOOT / 2, D / 2 - 2.95], [0, 0, 44])
    skin(IN * 2, FOOT - 0.2, VENEER, [0, FOOT / 2, D / 2 - 6 + VENEER / 2], [0, 0, 44], true)

    // fronts: two doors on hinges, three drawers on runners
    const grip = (len: number, upright: boolean) => {
      const g = new Group(), bar = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = mesh(board(upright ? h : w, upright ? w : h, d, 0, 0, 0.25), this.steel, true, true); m.position.set(upright ? y : x, upright ? x : y, z); g.add(m) }
      bar(len, 1.2, GRIP.t, 0, 0, FRONT + GRIP.off + GRIP.t / 2)
      for (const s of [-1, 1]) bar(1.2, 1.2, GRIP.off + 0.4, s * (len / 2 - 3), 0, FRONT + GRIP.off / 2)
      return g
    }
    const zinc = new MeshStandardMaterial({ color: '#aeb2ab', roughness: 0.4, metalness: 0.3 })
    for (const s of [-1, 1]) {
      const g = new Group(), w = DOOR + VENEER, h = H, hinge = s * (W / 2 + VENEER), cx = hinge - s * w / 2, cy = y0 + h / 2
      g.position.set(hinge, cy, D / 2)
      const m = mesh(board(w, h, FRONT, cx, cy, 0.25), this.kit.material, true, true); m.position.set(cx - hinge, 0, FRONT / 2 + 0.05); g.add(m)
      const b = grip(84, true); b.position.set(-s * (w - 4.4), 0, 0); g.add(b)
      for (const y of [-h / 2 + 12, -h / 6, h / 6, h / 2 - 12]) { const c = mesh(board(5.4, 4.6, 1.2, 0, 0, 0.4), zinc, false, true); c.position.set(-s * 6, y, -0.5); g.add(c) }
      this.scene.add(g)
      this.fronts.push({ g, dir: s, slide: false, home: [hinge, cy, D / 2], order: s < 0 ? 0 : 0.6 })
      segs.push({ g: new EdgesGeometry(board(DOOR, h, FRONT, 0, 0, 0)), x: s * (W - DOOR) / 2, y: cy, z: (D + FRONT) / 2 })
    }
    const joint = new MeshBasicMaterial({ color: '#2b241c' })
    for (let i = 0; i < DRAWER.n; i++) {
      const g = new Group(), h = DRAWER.h, y = y0 + h / 2 + i * DRAWER.step, w = bay * 2 - GAP
      g.position.set(0, y, D / 2)
      const f = mesh(board(w, h, FRONT, 0, y, 0.25), this.kit.material, true, true); f.position.z = FRONT / 2 + 0.05; g.add(f)
      const box = mesh(board(w - 8, h - 9, D - 8, 0, 0, 0.3), maple(), true, true); box.position.set(0, -2, -(D - 8) / 2); g.add(box)
      // a dark plate inside the front, seen only in the joints round it
      const over = i < DRAWER.n - 1 ? GAP : 0, dark = mesh(plane(w + 2 * GAP, h + over), joint); dark.position.set(0, over / 2, FRONT - 0.4); g.add(dark)
      const b = grip(30, false); b.position.y = h / 2 - 5; g.add(b)
      this.scene.add(g)
      this.fronts.push({ g, dir: 0, slide: true, home: [0, y, D / 2], order: 1 + i * 0.35 })
      segs.push({ g: new EdgesGeometry(board(w, h, FRONT, 0, 0, 0)), x: 0, y, z: (D + FRONT) / 2 })
    }
    // the strip of light over the open shelves, and what it throws on them
    const led = mesh(plane(bay * 2 - T - 1, 0.9), this.lamp); led.position.set(0, top - T - 0.6, D / 2 - 6)
    this.glow.position.set(0, top - T - 7, D / 2 - 9); this.scene.add(led, this.glow)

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

    // the socket stays on the wall for good: measured first, then seen through the opening in the back panel
    const s = new Group(); s.position.set(SOCKET.x, SOCKET.y, back + 0.6); this.scene.add(s)
    const tint = (color: string) => new MeshStandardMaterial({ color, roughness: 0.6 })
    add(mesh(board(8.4, 8.4, 1, 0, 0, 0.4), tint('#fbfbf8'), false, true), 0, 0, 0, s)
    for (const [r, x, z, color] of [[3.1, 0, 0.3, '#a9ada3'], [2.8, 0, 0.32, '#dfe2da'], [0.5, -1, 0.34, '#33362f'], [0.5, 1, 0.34, '#33362f']] as const)
      add(mesh(new CylinderGeometry(r, r, 0.5, 28), tint(color)), x, 0, z, s).rotation.x = Math.PI / 2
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
    this.skirt.opacity = this.plaster.opacity; this.flank.opacity = this.hollow.opacity
    const skin = Math.pow(1 - clamp((p - 0.725) / 0.08), 3)
    for (const { m, at, from } of this.skins) { m.visible = p > 0.725; m.position.set(at[0] + from[0] * skin, at[1] + from[1] * skin, at[2] + from[2] * skin) }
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
    this.lamp.opacity = smooth(0.94, 0.99, p); this.glow.intensity = 900 * this.lamp.opacity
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
