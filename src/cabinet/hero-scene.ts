// The hero cabinet. It takes its measurements from the page: every [data-cell] link is a compartment, and
// the scene is built in css pixels, so the plane z = 0 lines up with the DOM exactly. The DOM keeps the
// links, the labels and the focus; this draws the furniture.
import {
  AmbientLight, BoxGeometry, Color, CylinderGeometry, DirectionalLight, Group, type Material, type Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, ShadowMaterial, type Vector2, Vector3, WebGLRenderer,
} from 'three'
import type { Front } from '@/lib/sections'
import { clamp, lerp } from './ease'
import { board, contactTexture, FinishKit, framedFront, fuse, grip, innerMaterial, mesh, photoMaterial, photoTexture, plane, stoneTexture } from './kit'

export interface CellSpec { x: number; y: number; w: number; h: number; front: Front; img: HTMLImageElement }
/** A run is a block of compartments with one top edge; `top` gives it a stone worktop. */
export interface RunSpec { x: number; y: number; w: number; h: number; top: boolean }
export interface Layout { width: number; height: number; cells: CellSpec[]; runs: RunSpec[]; floor: number }

const T = 13             // thickness of a front
const GAP = 1.6          // shadow gap around a front
const WALL = 9            // half a carcass board: two compartments share one of 18
// radians: a door stops at 107 degrees like any cabinet hinge, a flap stops level, under the worktop or above the floor
const OPEN = { x: 1.57, y: 1.86 }

/** A rod between a point on a front and a point in the carcass: a hinge arm or a stay. It follows the front. */
interface Rod { m: Mesh; group: Group; on: Vector3; to: Vector3; len?: number }
interface Cell { spec: CellSpec; hinges: { group: Group; axis: 'x' | 'y'; dir: number }[]; rods: Rod[]; photo: Mesh; amount: number; cx: number; cy: number; pw: number; ph: number }

/** The width of the frame around a front's panel. */
const frameOf = ({ w, h, front }: CellSpec, small: boolean) =>
  clamp(Math.min(front === 'pair' ? w / 2 : w, h) * 0.15, small ? 15 : 22, small ? 24 : 42)

export class HeroScene {
  readonly renderer: WebGLRenderer
  readonly kit: FinishKit
  private scene = new Scene()
  private camera = new PerspectiveCamera()
  private root = new Group()
  private sun = new DirectionalLight(0xffffff, 2.2)
  private cells: Cell[] = []
  private L: Layout | null = null
  private D = 2000
  private depth = 150
  private eye = { x: 0, y: 0 }
  private walk = { i: 0, p: 0, aim: 0.5 }
  private near = { i: -1, zoom: 1, x: 0.5, y: 0.5 }
  private trash: { dispose(): void }[] = []
  dirty = true

  private deep = { value: 150 }
  private inner = innerMaterial(this.deep)
  private stone = new MeshStandardMaterial({ color: '#d8d6cf', roughness: 0.5 })
  private zinc = new MeshStandardMaterial({ color: '#a7a9a3', roughness: 0.4, metalness: 0.25 })
  private steel = new MeshStandardMaterial({ color: '#22231f', roughness: 0.5, metalness: 0.2 })
  private plinth = new MeshStandardMaterial({ color: '#2a2b27', roughness: 0.9 })
  private shade = new ShadowMaterial({ opacity: 0.2, color: new Color('#23261f') })
  private ground = new MeshBasicMaterial({ color: '#e4e6e0' })
  private contact = new MeshBasicMaterial({ transparent: true, depthWrite: false })

  constructor(canvas: HTMLCanvasElement, private small: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.renderer.shadowMap.autoUpdate = false
    this.kit = new FinishKit(this.renderer, small ? 0.62 : 1)
    this.contact.map = contactTexture()
    this.stone.map = stoneTexture()
    this.kit.texture('oak').then(t => { this.inner.grain.value = t; this.dirty = true }).catch(() => {})
    this.scene.add(new AmbientLight(0xf4f6ff, 1.9), this.sun, this.sun.target, this.root)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.setScalar(small ? 2048 : 4096)
    this.sun.shadow.radius = 7
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 1.2
  }

  build(L: Layout) {
    this.trash.forEach(d => d.dispose()); this.trash = []
    this.root.clear()
    const amounts = this.cells.map(c => c.amount)
    this.L = L
    const { width: W, height: H } = L
    this.D = Math.max(W, H) * 1.45
    this.deep.value = this.depth = this.small ? 78 : Math.round(clamp(W * 0.1, 110, 190))
    this.renderer.setSize(W, H, false)
    this.camera.fov = (2 * Math.atan(H / 2 / this.D) * 180) / Math.PI
    this.camera.aspect = W / H
    this.camera.near = 20
    this.camera.far = this.D * 2

    this.sun.position.set(-W * 0.42, H * 0.75, this.D * 0.62)
    const s = this.sun.shadow.camera
    s.left = -W * 0.62; s.right = W * 0.62; s.top = H * 0.72; s.bottom = -H * 0.72; s.near = 10; s.far = this.D * 2.2
    s.updateProjectionMatrix()

    const X = (x: number) => x - W / 2, Y = (y: number) => H / 2 - y
    const add = <M extends Mesh>(m: M, x: number, y: number, z: number, parent: Group = this.root) => {
      m.position.set(x, y, z); parent.add(m); this.trash.push(m.geometry); return m
    }
    const d = this.depth

    // the wall behind and the floor below only catch shadows; their colour is the page's own
    add(mesh(plane(W * 1.4, H * 1.4), this.shade, false, true), 0, 0, -d)

    const ground = H - L.floor + 200
    add(mesh(plane(W * 1.6, ground), this.ground), 0, Y(L.floor) - ground / 2, -22)

    const gable = this.small ? 3 : 5, edge = Math.min(...L.runs.map(r => r.x))
    for (const r of L.runs) {
      const cx = X(r.x + r.w / 2), cy = Y(r.y + r.h / 2)
      // the ends stand a little proud of the compartments, and a hair behind their edges where two runs meet
      for (const x of [X(r.x) - gable / 2, X(r.x + r.w) + gable / 2])
        if (!r.top || L.runs.length === 1 || x < X(edge)) add(mesh(board(gable, r.h, d, x, cy, 0.8), this.kit.material, true, true), x, cy, -d / 2 - T - 0.3)
      if (r.top) {
        const t = this.small ? 11 : 18, over = gable + (this.small ? 4 : 7)
        add(mesh(board(r.w + over * (L.runs.length === 1 ? 2 : 1), t, d + 20, cx, 0, 1.6), this.stone, true, true), cx - (L.runs.length === 1 ? 0 : over / 2), Y(r.y) + t / 2 + 1.5, -d / 2 + 6)
      } else {
        add(mesh(board(r.w + gable * 2, gable, d, cx, 0, 0.8, true), this.kit.material, true, true), cx, Y(r.y) + gable / 2, -d / 2 - T - 0.3)
      }
      const foot = L.floor - (r.y + r.h)
      if (foot > 2) {
        add(mesh(board(r.w - 28, foot + 14, 10, 0, 0, 0), this.plinth, false, true), cx, Y(r.y + r.h) - foot / 2 - 7, -34)      // down past the edge of the floor
        add(mesh(plane(r.w + 40, this.small ? 18 : 34), this.contact), cx, Y(L.floor) - (this.small ? 9 : 17), -20)
      }
    }

    const u = this.small ? 0.62 : 1
    this.cells = L.cells.map((c, i) => {
      const cx = X(c.x + c.w / 2), cy = Y(c.y + c.h / 2)
      const iw = c.w - WALL * 2, ih = c.h - WALL * 2
      // the carcass round the opening: pale inside, its front edges and outer faces in the veneer of the fronts
      const veneer = this.kit.material, pale = this.inner.material
      const rim = (w: number, h: number, x: number, y: number, inside: number, lying: boolean) =>
        add(mesh(board(w, h, d, x, y, 0, lying), [0, 1, 2, 3, 4, 5].map(f => (f === inside ? pale : veneer)) as Material[], false, true), x, y, -d / 2 - T)
      rim(WALL, c.h, cx - c.w / 2 + WALL / 2, cy, 0, false); rim(WALL, c.h, cx + c.w / 2 - WALL / 2, cy, 1, false)
      rim(iw, WALL, cx, cy + c.h / 2 - WALL / 2, 3, true); rim(iw, WALL, cx, cy - c.h / 2 + WALL / 2, 2, true)

      const mat = photoMaterial(photoTexture(c.img))
      mat.uniforms.uSize.value.set(iw, ih)
      this.trash.push(mat, mat.uniforms.map.value)
      const photo = add(mesh(plane(iw, ih), mat), cx, cy, -d + 2)

      const hinges: Cell['hinges'] = [], rods: Rod[] = []
      const rod = (group: Group, on: [number, number, number], to: [number, number, number], w: number, t: number, len?: number) => {
        const m = mesh(new BoxGeometry(w, t, 1).translate(0, 0, 0.5), len ? this.steel : this.zinc, true, true)
        add(m, 0, 0, 0); rods.push({ m, group, on: new Vector3(...on), to: new Vector3(...to), len })
      }
      const fw = c.w - GAP * 2, fh = c.h - GAP * 2, flap = c.front === 'up' || c.front === 'down'
      const t = this.small ? 3.4 : 5, frame = frameOf(c, this.small), inset = frame * 0.46
      const L_ = cx - fw / 2, R = cx + fw / 2, U = cy + fh / 2, B = cy - fh / 2
      const bh = Math.min(fh * 0.3, 150), bw = Math.min(fw * 0.3, 120)
      // a front turns about an edge of its back; the one that lifts turns about its face, to stay clear of the worktop
      const door = (w: number, h: number, ox: number, oy: number, px: number, py: number, dir: number, bar: [number, number]) => {
        const g = new Group(), axis = flap ? 'x' as const : 'y' as const, back = c.front === 'up' ? -T : 0
        g.position.set(px, py, -T - back); this.root.add(g)
        add(mesh(framedFront(w, h, T, ox, oy, frame, flap), veneer, true, true), ox - px, oy - py, back + T / 2, g)
        add(mesh(grip(flap ? bw : bh, !flap, t, t * (this.small ? 1.5 : 1.9)), this.steel, true, true), bar[0] - px, bar[1] - py, back + T, g)
        hinges.push({ group: g, axis, dir })
        // concealed hinges: a cup let into the frame, a plate on the wall of the carcass, an arm between them
        const s = Math.sign((flap ? oy - py : ox - px)), cup = Math.min(frame * 0.27, 9.5 * u), at = frame * 0.5
        const span = flap ? w : h, n = span < 250 * u ? 2 : span < 420 * u ? 3 : 4
        for (let k = 0; k < n; k++) {
          const q = (k / (n - 1) - 0.5) * (span - Math.min(span * 0.3, 104 * u))
          const plate = board(flap ? cup * 1.5 : cup * 1.7, flap ? cup * 1.7 : cup * 3.1, 1.2, 0, 0, 0.5)
          if (flap) plate.scale(2, 1, 1)
          const dish = new CylinderGeometry(cup, cup, 1.6, 24).rotateX(Math.PI / 2).translate(0, 0, -0.7)
          add(mesh(fuse([plate, dish]), this.zinc, false, true), flap ? ox - px + q : s * at, flap ? s * at : q, back - 0.4, g)
          const wx = px - s * GAP + s * (WALL + 2 * u), wy = py - s * GAP + s * (WALL + 2 * u), deep = Math.min(44 * u, d * 0.4)
          add(mesh(board(flap ? cup * 1.3 : 4 * u, flap ? 4 * u : cup * 1.3, deep, 0, 0, 0.8), this.zinc, true, true), flap ? ox + q : wx, flap ? wy : oy + q, -T - 5 * u - deep / 2)
          const screw = (x: number, y: number, z: number) => { const g = new CylinderGeometry(1.7 * u, 1.7 * u, 0.5, 12); return (flap ? g : g.rotateZ(Math.PI / 2)).translate(x, y, z) }
          const face = s * 2.1 * u
          add(mesh(fuse([0.18, -0.26].map(f => screw(flap ? 0 : face, flap ? face : 0, deep * f))), this.steel), flap ? ox + q : wx, flap ? wy : oy + q, -T - 5 * u - deep / 2)
          rod(g, flap ? [ox - px + q, s * at, back - 2] : [s * at, q, back - 2], flap ? [ox + q, wy, -T - 9 * u] : [wx, oy + q, -T - 9 * u], flap ? cup * 1.1 : 3.4 * u, flap ? 3.4 * u : cup * 1.1)
        }
        // a flap also hangs on a stay at either side
        if (flap) for (const e of [-1, 1]) {
          const x = e * (w / 2 - WALL - 5 * u), on: [number, number, number] = [ox - px + x, s * h * 0.46, back - 2], to: [number, number, number] = [ox + x, py + s * h * 0.6, -T - d * 0.42]
          rod(g, on, to, 2.6 * u, 2.6 * u)
          rod(g, on, to, 5.4 * u, 5.4 * u, h * 0.42)
        }
      }
      switch (c.front) {
        case 'left':  door(fw, fh, cx, cy, L_, cy, -1, [R - inset, cy]); break
        case 'right': door(fw, fh, cx, cy, R, cy, 1, [L_ + inset, cy]); break
        case 'up':    door(fw, fh, cx, cy, cx, U, -1, [cx, B + inset]); break
        case 'down':  door(fw, fh, cx, cy, cx, B, 1, [cx, U - inset]); break
        case 'pair': {
          const w = fw / 2 - GAP / 2
          door(w, fh, L_ + w / 2, cy, L_, cy, -1, [cx - inset, cy])
          door(w, fh, R - w / 2, cy, R, cy, 1, [cx + inset, cy])
        }
      }
      return { spec: c, hinges, rods, photo, amount: amounts[i] ?? (c.front === 'niche' ? 1 : 0), cx, cy, pw: iw, ph: ih }
    })
    this.cells.forEach((_, i) => { this.crop(i, 0); this.open(i, this.cells[i].amount) })
    this.move()
    this.dirty = true
  }

  /** 0 closed, 1 fully open. */
  open(i: number, amount: number) {
    const c = this.cells[i]
    if (!c) return
    c.amount = amount
    for (const h of c.hinges) h.group.rotation[h.axis] = h.dir * amount * OPEN[h.axis]
    for (const { m, group, on, to, len } of c.rods) {
      m.position.copy(to)
      const end = new Vector3().copy(on).applyEuler(group.rotation).add(group.position)
      m.lookAt(end)
      m.scale.z = Math.min(len ?? Infinity, to.distanceTo(end))
    }
    ;(c.photo.material as ShaderMaterial).uniforms.uLit.value = clamp(amount * 2.2)
    this.renderer.shadowMap.needsUpdate = true
    this.dirty = true
  }
  /** How far the photo's edges stand inside the edges of its opening, seen from straight ahead, in px. */
  inset(i: number) {
    const c = this.cells[i], f = this.D / (this.D + this.depth - 2), { w, h } = c.spec
    return {
      left: Math.max(9, (c.cx - c.pw / 2) * f - (c.cx - w / 2)), right: Math.max(9, c.cx + w / 2 - (c.cx + c.pw / 2) * f),
      top: Math.max(9, c.cy + h / 2 - (c.cy + c.ph / 2) * f), bottom: Math.max(9, (c.cy - c.ph / 2) * f - (c.cy - h / 2)),
    }
  }
  amount(i: number) { return this.cells[i]?.amount ?? 0 }
  /** Where the flat of a front's panel begins, in px from the front's edge. */
  panel(i: number) { return frameOf(this.cells[i].spec, this.small) * 1.6 }

  /** Where the visitor stands, in px from the middle of the screen. The front plane never moves. */
  look(x: number, y: number) { this.eye.x = x; this.eye.y = y; this.dirty = true }

  /** Lean towards one spot of a photo without leaving the front of the cabinet. x and y run 0 to 1 from the photo's lower left. */
  lean(i: number, zoom: number, x: number, y: number) {
    if (this.near.i === i && Math.abs(this.near.zoom - zoom) < 0.001) return
    this.near = { i, zoom, x, y }
    this.crop(i, 0); this.dirty = true
  }

  /** Walk into compartment i: 0 in front of the cabinet, 1 its photo fills the window. In a window narrower than the
   *  photo, `aim` says which part of it to walk to, as object-position does: 0 left, 1 right. Returns the DOM
   *  transform; k, px, py: the size and the shift that lay the same photo, fitted to the window, exactly over this
   *  one; and end: s on arrival. */
  walkIn(i: number, p: number, aim = 0.5) {
    this.walk = { i, p, aim }
    this.crop(i, p)
    this.move()
    this.dirty = true
    return this.dom
  }
  dom = { s: 1, x: 0, y: 0, k: 1, px: 0, py: 0, end: 1 }

  private move() {
    const { L, camera, D } = this
    const c = this.cells[this.walk.i]
    if (!L) return
    let s = 1, x = 0, y = 0, end = 1
    if (c && this.walk.p > 0) {
      const near = Math.min((c.pw * D) / L.width, (c.ph * D) / L.height) * 0.96   // distance at which the photo covers the window
      end = D / (near - this.depth + 2)
      s = Math.pow(end, this.walk.p)
      const f = (1 - 1 / s) / (1 - 1 / end)
      x = c.cx * f; y = c.cy * f
    }
    const k = 1 - this.walk.p
    const ex = this.eye.x * k, ey = this.eye.y * k, z = D / s
    camera.position.set(x + ex, y + ey, z)
    camera.updateProjectionMatrix()
    // shear the frustum so the front plane stays put while the eye moves
    const m = camera.projectionMatrix.elements
    m[8] = (-m[0] * ex) / z; m[9] = (-m[5] * ey) / z
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    this.dom = { s, x, y, k: 1, px: 0, py: 0, end }
    if (c && this.walk.p > 0) {
      const u = (c.photo.material as ShaderMaterial).uniforms, q = D / (z + this.depth - 2)
      const ar = c.spec.img.naturalWidth / c.spec.img.naturalHeight || 1.5, fit = Math.max(L.width, L.height * ar)
      const w = (c.pw * q) / u.uCrop.value.x                                       // the whole photo's width on the screen
      this.dom.k = w / fit
      this.dom.px = (c.cx - x) * q + ((this.walk.aim - 0.5) * (1 - L.width / fit) - u.uPan.value.x) * w
      this.dom.py = (y - c.cy) * q
    }
  }

  // Cover-fit the photo to its compartment, easing to the crop a full-window photo would have.
  private crop(i: number, p: number) {
    const c = this.cells[i], L = this.L
    if (!c || !L) return
    const u = (c.photo.material as ShaderMaterial).uniforms
    const ar = c.spec.img.naturalWidth / c.spec.img.naturalHeight || 1.5
    const cover = (box: number): [number, number] => (box > ar ? [1, ar / box] : [box / ar, 1])
    const a = cover(c.pw / c.ph)
    if (p > 0) {
      const near = Math.min((c.pw * this.D) / L.width, (c.ph * this.D) / L.height) * 0.96
      const seen = [(L.width * near) / this.D / c.pw, (L.height * near) / this.D / c.ph]
      const full = cover(L.width / L.height)
      const end = [full[0] / seen[0], full[1] / seen[1]], k = Math.max(1, ...end)   // never past the edge of the photo
      ;(u.uCrop.value as Vector2).set(lerp(a[0], end[0] / k, p), lerp(a[1], end[1] / k, p))
      ;(u.uPan.value as Vector2).set((this.walk.aim - 0.5) * (1 - full[0]) * p, 0)
    } else {
      const { zoom, x, y } = this.near.i === i ? this.near : { zoom: 1, x: 0.5, y: 0.5 }, w = a[0] / zoom, h = a[1] / zoom, k = Math.min(1, (zoom - 1) / 0.4)
      ;(u.uCrop.value as Vector2).set(w, h)
      ;(u.uPan.value as Vector2).set((clamp(x, w / 2, 1 - w / 2) - 0.5) * k, (clamp(y, h / 2, 1 - h / 2) - 0.5) * k)
    }
    u.uShade.value = 1 - clamp(p * 1.6)
  }

  render() {
    if (!this.dirty) return false
    this.dirty = false
    this.move()
    this.renderer.render(this.scene, this.camera)
    return true
  }

  dispose() {
    this.trash.forEach(d => d.dispose())
    this.kit.dispose()
    this.stone.map?.dispose()
    ;[this.inner.material, this.zinc, this.stone, this.steel, this.plinth, this.shade, this.ground, this.contact].forEach(m => m.dispose())
    this.renderer.dispose()
  }
}
