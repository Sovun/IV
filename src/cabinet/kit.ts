// Parts shared by the two cabinets (the hero and the process): finishes, fronts, compartments.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, DataTexture, Float32BufferAttribute,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, MirroredRepeatWrapping, PlaneGeometry,
  RGBAFormat, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, type WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FINISHES, type FinishId } from '@/lib/finish'

const white = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, RGBAFormat)
white.colorSpace = SRGBColorSpace
white.needsUpdate = true

/** One material for every front, so the veneer runs on from door to door. A change of finish sweeps across. */
export class FinishKit {
  readonly uniforms = {
    tA: { value: white as Texture }, tB: { value: white as Texture },
    sA: { value: new Vector2(100, 100) }, sB: { value: new Vector2(100, 100) },
    cA: { value: new Color('#ffffff') }, cB: { value: new Color('#ffffff') },
    gA: { value: 0 }, gB: { value: 0 },          // how dark the glaze settles in the profile of a framed front
    uEdge: { value: -1e5 },          // px: fronts left of this line already wear finish B
  }
  readonly material: MeshStandardMaterial
  private cache = new Map<FinishId, Promise<Texture>>()
  private loader = new TextureLoader()

  /** With `leaf` the fronts are laid with leaves of veneer that wide and that long, every other one turned over like a
   *  page (book-matched), counted from the axis of the piece. Without it the map simply runs on, `scale` times its size. */
  constructor(private renderer: WebGLRenderer, private scale = 1, private leaf?: [width: number, length: number]) {
    this.material = new MeshStandardMaterial({ roughness: 0.62, metalness: 0 })
    this.material.defines = { ...this.material.defines, USE_UV: '' }
    this.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aFace; varying vec4 vFace;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = aFace;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>
          uniform sampler2D tA, tB; uniform vec2 sA, sB; uniform vec3 cA, cB; uniform float uEdge, gA, gB; varying vec4 vFace;
          float turned = 0.0;        // a leaf turned over takes the light a little differently
          // which part of which board a point is cut from: panels show the crown of the grain, frames run straight
          vec2 grain(vec2 size) {
            vec2 g = vFace.y > 2.5 ? vUv.yx : vUv;
            ${leaf ? `vec2 l = g / vec2(${leaf.map(n => n.toFixed(3))}); float at = fract(l.x + 0.5), over = mod(floor(l.x + 0.5), 2.0);
            turned = over; return vec2(mix(size.x, size.y, over > 0.5 ? 1.0 - at : at), l.y);` : ''}
            if (vFace.y > 0.5) g += size * vec2(vFace.y < 1.5 ? 0.32 : 0.8, 0.34 + 0.14 * sin(vFace.z + vFace.w)) - vFace.zw;
            return g / size;
          }`)
        .replace('#include <map_fragment>', `
          vec3 fa = texture2D(tA, grain(sA)).rgb * cA;
          vec3 fb = texture2D(tB, grain(sB)).rgb * cB;
          float side = smoothstep(uEdge - 24.0, uEdge + 24.0, vUv.x);
          diffuseColor.rgb *= (1.0 - 0.05 * turned) * mix(fb, fa, side) * mix(vec3(1.0), vec3(0.17, 0.1, 0.06), vFace.x * mix(gB, gA, side));`)
    }
  }

  texture(id: FinishId): Promise<Texture> {
    const { map } = FINISHES[id]
    if (!map) return Promise.resolve(white)
    let p = this.cache.get(id)
    if (!p) {
      p = this.loader.loadAsync(map).then((t) => {
        t.colorSpace = SRGBColorSpace
        t.wrapS = t.wrapT = MirroredRepeatWrapping     // mirrored veneer, the way a joiner lays it
        t.minFilter = LinearMipmapLinearFilter
        t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
        return t
      })
      this.cache.set(id, p)
    }
    return p
  }

  /** Loads a finish into slot B. The caller then sweeps uEdge across and calls commit(). */
  async stage(id: FinishId) {
    const f = FINISHES[id]
    const t = await this.texture(id)
    this.uniforms.tB.value = t
    if (this.leaf) this.uniforms.sB.value.set(...f.leaf)
    else this.uniforms.sB.value.set(f.size[0] * this.scale, f.size[1] * this.scale)
    this.uniforms.cB.value.set(f.color)
    this.uniforms.gB.value = f.glaze
  }
  commit() {
    const u = this.uniforms
    u.tA.value = u.tB.value; u.sA.value.copy(u.sB.value); u.cA.value.copy(u.cB.value); u.gA.value = u.gB.value
    u.uEdge.value = -1e5
  }
  async set(id: FinishId) { await this.stage(id); this.commit() }

  dispose() {
    this.material.dispose()
    this.cache.forEach(p => p.then(t => t.dispose()).catch(() => {}))
  }
}

/** A board with sanded edges. Its uv is the place it takes in the cabinet, in px, so grain is continuous;
 *  a `lying` board has its grain along its length instead. */
export function board(w: number, h: number, t: number, ox: number, oy: number, radius = 1.4, lying = false): BufferGeometry {
  const g = radius > 0 ? new RoundedBoxGeometry(w, h, t, 2, Math.min(radius, t / 2.1)) : new BoxGeometry(w, h, t)
  const pos = g.attributes.position, nor = g.attributes.normal
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    // on an edge the grain goes on round the corner, so depth stands in for the side that faces away
    uv[i * 2] = pos.getX(i) + ox + (Math.abs(nor.getX(i)) > 0.7 ? pos.getZ(i) : 0)
    uv[i * 2 + 1] = pos.getY(i) + oy + (Math.abs(nor.getY(i)) > 0.7 ? pos.getZ(i) : 0)
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  const face = new Float32Array(pos.count * 4)
  if (lying) for (let i = 0; i < pos.count; i++) face.set([0, 3, oy, ox], i * 4)
  g.setAttribute('aFace', new BufferAttribute(face, 4))
  return g
}

/** A framed front: mitred rails and stiles, a moulding, and a raised panel in the groove; on the back the same frame with
 *  a flat panel let into it, which on a flap has its grain `lying`. Same uv as a board; aFace carries the glaze, the kind
 *  of piece (1 panel, 2 stile, 3 rail) and its middle, across the grain and along it. */
export function framedFront(w: number, h: number, t: number, ox: number, oy: number, frame: number, lying = false): BufferGeometry {
  const u = Math.max(0.7, frame / 40), F = frame, P = frame * 1.55
  // from the outer edge inwards: inset, height over the face, glaze
  const profile = [
    [0, 1.2 - t, 0], [0, -1.2, 0.2], [1.2, 0, 0.4], [3.6, 0, 0],
    [F - 10.4 * u, 0, 0], [F - 9.4 * u, -0.1, 0.9], [F - 8.6 * u, -1.6 * u, 1], [F - 7.8 * u, -0.9 * u, 0.7],
    [F - 6.6 * u, -0.6 * u, 0], [F - 4.6 * u, -1.2 * u, 0], [F - 3 * u, -2.5 * u, 0.15], [F - 2.1 * u, -4.2 * u, 0.8], [F - 1.6 * u, -5.4 * u, 1],
    [F, -5.4 * u, 1], [F + 1.4 * u, -5.1 * u, 0.4], [F + 3.4 * u, -4.6 * u, 0],
    [P - 1.8 * u, -1.7 * u, 0], [P - 0.8 * u, -1.5 * u, 0.85], [P, -0.4 * u, 1], [P + 1.2 * u, -0.2 * u, 0.45], [P + 2.8 * u, -0.2 * u, 0],
  ]
  const back = [[0, 1.2, 0.2], [1.2, 0, 0.4], [3.6, 0, 0], [F - 1.8 * u, 0, 0], [F - 0.8 * u, 0.4 * u, 0.8], [F, 3.4 * u, 1], [F + 1.6 * u, 3.6 * u, 0.6], [F + 6 * u, 3.6 * u, 0]]
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], face: number[] = [], index: number[] = []
  const quad = (pts: number[][], n: number[], glaze: number[], kind: number, mid: number, along: number) => {
    const at = pos.length / 3
    pts.forEach(([x, y, z], i) => {
      pos.push(x, y, z); nor.push(n[0], n[1], n[2]); face.push(glaze[i], kind, mid, along)
      uv.push(x + ox + (Math.abs(n[0]) > 0.99 ? z : 0), y + oy + (Math.abs(n[1]) > 0.99 ? z : 0))
    })
    index.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  const ring = (d: number, z: number) => [[-w / 2 + d, -h / 2 + d, z], [w / 2 - d, -h / 2 + d, z], [w / 2 - d, h / 2 - d, z], [-w / 2 + d, h / 2 - d, z]]
  const inward = [[0, 1], [-1, 0], [0, -1], [1, 0]], top = t / 2
  const mids = [oy - h / 2 + F / 2, ox + w / 2 - F / 2, oy + h / 2 - F / 2, ox - w / 2 + F / 2]
  const face4 = (side: 1 | -1, line: number[][], kind: [panel: number, mid: number, along: number]) => {
    for (let i = 1; i < line.length; i++) {
      const [d0, z0, g0] = line[i - 1], [d1, z1, g1] = line[i]
      const a = ring(d0, side * top + z0), b = ring(d1, side * top + z1), len = Math.hypot(d1 - d0, z1 - z0), panel = d0 >= F
      inward.forEach(([x, y], k) => {
        const m = (k + 1) % 4, n = (-side * (z1 - z0)) / len, pts = [a[k], a[m], b[m], b[k]], dark = [g0, g0, g1, g1]
        if (side < 0) { pts.reverse(); dark.reverse() }
        const [what, mid, along] = panel ? kind : [k % 2 ? 2 : 3, mids[k], k % 2 ? oy : ox]
        quad(pts, [x * n, y * n, (side * (d1 - d0)) / len], dark, what, mid, along)
      })
    }
    const [d, z] = line[line.length - 1], flat = ring(d, side * top + z)
    quad(side < 0 ? flat.reverse() : flat, [0, 0, side], [0, 0, 0, 0], ...kind)
  }
  face4(1, profile, [1, ox, oy])
  face4(-1, back, lying ? [3, oy, ox] : [1, ox, oy])
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setAttribute('aFace', new Float32BufferAttribute(face, 4))
  g.setIndex(index)
  return g
}

/** Several parts of one metal fitting as one piece. */
export function fuse(parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map(p => { const g = p.index ? p.toNonIndexed() : p; g.deleteAttribute('aFace'); return g })
  const one = mergeGeometries(plain)
  parts.forEach(p => p.dispose())
  return one
}
/** A bar handle on two posts, standing on the plane z = 0. `t` is the thickness, `off` the air behind the bar. */
export function grip(len: number, upright: boolean, t: number, off: number): BufferGeometry {
  const part = (along: number, d: number, at: number, z: number) =>
    board(upright ? t : along, upright ? along : t, d, 0, 0, t * 0.2).translate(upright ? 0 : at, upright ? at : 0, z)
  const e = len / 2 - Math.min(len * 0.12, 14)
  return fuse([part(len, t, 0, off + t / 2), part(t, off + 1, e, off / 2), part(t, off + 1, -e, off / 2)])
}

/** The inside of a compartment: pale wood with its own quiet grain, darker the deeper it goes. */
export function innerMaterial(depth: { value: number }) {
  const m = new MeshStandardMaterial({ color: '#dcc8ab', roughness: 0.8 })
  const grain = { value: white as Texture }
  m.defines = { ...m.defines, USE_UV: '' }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tGrain: grain, uDepth: depth })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aFace; varying vec2 vIn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = vec2(aFace.y, position.z);')
    s.fragmentShader = s.fragmentShader
      .replace('#include <uv_pars_fragment>', '#include <uv_pars_fragment>\nuniform sampler2D tGrain; uniform float uDepth; varying vec2 vIn;')
      .replace('#include <map_fragment>', `
        float line = dot(texture2D(tGrain, (vIn.x > 2.5 ? vUv.yx : vUv) / vec2(520.0, 900.0)).rgb, vec3(0.333));
        float deep = smoothstep(0.5, -0.5, vIn.y / uDepth);
        diffuseColor.rgb *= mix(1.0, line / 0.3, 0.3) * mix(1.04, 0.7, deep * deep);`)
  }
  return { material: m, grain }
}

/** Quartz with fine grit, like the worktops in the photos. */
export function stoneTexture() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d')!
  g.fillStyle = '#eeece6'; g.fillRect(0, 0, n, n)
  let r = 7
  const rand = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }       // the same stone on every visit
  for (let i = 0; i < 1300; i++) {
    const v = rand(); g.fillStyle = v < 0.45 ? 'rgb(140 136 126 / 0.42)' : v < 0.8 ? 'rgb(255 255 252 / 0.9)' : 'rgb(128 104 78 / 0.36)'
    g.beginPath(); g.ellipse(rand() * n, rand() * n, 0.4 + rand() * 1.1, 0.4 + rand() * 0.7, rand() * 3, 0, 7); g.fill()
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = MirroredRepeatWrapping; t.repeat.set(1 / 150, 1 / 150); t.anisotropy = 4
  return t
}

export function photoTexture(img: HTMLImageElement): Texture {
  const t = new Texture(img)
  t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  t.minFilter = LinearFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}

/** The photo at the back of a compartment: cover-fitted, lit when the door opens, shaded where the walls meet it. */
export function photoMaterial(map: Texture) {
  return new ShaderMaterial({
    uniforms: {
      map: { value: map }, uCrop: { value: new Vector2(1, 1) }, uPan: { value: new Vector2(0, 0) }, uSize: { value: new Vector2(1, 1) },
      uLit: { value: 0 }, uShade: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform vec2 uCrop, uPan, uSize; uniform float uLit, uShade; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(map, (vUv - 0.5) * uCrop + 0.5 + uPan).rgb;
        vec2 e = min(vUv, 1.0 - vUv) * uSize;
        float ao = mix(1.0, 0.55 + 0.45 * smoothstep(0.0, 34.0, min(e.x, (1.0 - vUv.y) * uSize.y)), uShade);
        float foot = mix(1.0, 0.38 + 0.62 * smoothstep(0.0, 118.0, vUv.y * uSize.y), uShade);
        gl_FragColor = vec4(c * ao * foot * mix(0.10, 1.0, uLit), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

let glow: CanvasTexture | null = null
/** A soft pool of shade, used where furniture meets the floor. */
export function contactTexture() {
  if (glow) return glow
  const c = document.createElement('canvas'); c.width = 64; c.height = 64
  const g = c.getContext('2d')!, px = g.createImageData(64, 64)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const side = Math.min(1, Math.min(x, 63 - x) / 5), down = 1 - y / 63
    px.data.set([20, 22, 18, 82 * down ** 3 * side * side * (3 - 2 * side)], (y * 64 + x) * 4)
  }
  g.putImageData(px, 0, 0)
  glow = new CanvasTexture(c); glow.colorSpace = SRGBColorSpace
  return glow
}

export const plane = (w: number, h: number) => new PlaneGeometry(w, h)
export const mesh = (g: BufferGeometry, m: Mesh['material'], cast = false, receive = false) => {
  const o = new Mesh(g, m); o.castShadow = cast; o.receiveShadow = receive; return o
}
