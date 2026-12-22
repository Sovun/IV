// Parts shared by the two cabinets (the hero and the process): finishes, fronts, compartments.
import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, DataTexture,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, MirroredRepeatWrapping, PlaneGeometry,
  RGBAFormat, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, type WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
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
    uEdge: { value: -1e5 },          // px: fronts left of this line already wear finish B
  }
  readonly material: MeshStandardMaterial
  private cache = new Map<FinishId, Promise<Texture>>()
  private loader = new TextureLoader()

  constructor(private renderer: WebGLRenderer, private scale = 1) {
    this.material = new MeshStandardMaterial({ roughness: 0.62, metalness: 0 })
    this.material.defines = { ...this.material.defines, USE_UV: '' }
    this.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D tA, tB; uniform vec2 sA, sB; uniform vec3 cA, cB; uniform float uEdge;`)
        .replace('#include <map_fragment>', `
          vec3 fa = texture2D(tA, vUv / sA).rgb * cA;
          vec3 fb = texture2D(tB, vUv / sB).rgb * cB;
          diffuseColor.rgb *= mix(fb, fa, smoothstep(uEdge - 24.0, uEdge + 24.0, vUv.x));`)
    }
  }

  private texture(id: FinishId): Promise<Texture> {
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
    this.uniforms.sB.value.set(f.size[0] * this.scale, f.size[1] * this.scale)
    this.uniforms.cB.value.set(f.color)
  }
  commit() {
    const u = this.uniforms
    u.tA.value = u.tB.value; u.sA.value.copy(u.sB.value); u.cA.value.copy(u.cB.value)
    u.uEdge.value = -1e5
  }
  async set(id: FinishId) { await this.stage(id); this.commit() }

  dispose() {
    this.material.dispose()
    this.cache.forEach(p => p.then(t => t.dispose()).catch(() => {}))
  }
}

/** A board with sanded edges. Its uv is the place it takes in the cabinet, in px, so grain is continuous. */
export function board(w: number, h: number, t: number, ox: number, oy: number, radius = 1.4): BufferGeometry {
  const g = radius > 0 ? new RoundedBoxGeometry(w, h, t, 2, Math.min(radius, t / 2.1)) : new BoxGeometry(w, h, t)
  const pos = g.attributes.position, nor = g.attributes.normal
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    // on an edge the grain goes on round the corner, so depth stands in for the side that faces away
    uv[i * 2] = pos.getX(i) + ox + (Math.abs(nor.getX(i)) > 0.7 ? pos.getZ(i) : 0)
    uv[i * 2 + 1] = pos.getY(i) + oy + (Math.abs(nor.getY(i)) > 0.7 ? pos.getZ(i) : 0)
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  return g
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
      uLit: { value: 0 }, uShade: { value: 1 }, uTop: { value: 0 },     // uTop: the label sits at the top
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform vec2 uCrop, uPan, uSize; uniform float uLit, uShade, uTop; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(map, (vUv - 0.5) * uCrop + 0.5 + uPan).rgb;
        vec2 e = min(vUv, 1.0 - vUv) * uSize;
        float ao = mix(1.0, 0.55 + 0.45 * smoothstep(0.0, 34.0, min(e.x, (1.0 - vUv.y) * uSize.y)), uShade);
        float foot = mix(1.0, 0.38 + 0.62 * smoothstep(0.0, 92.0, mix(vUv.y, 1.0 - vUv.y, uTop) * uSize.y), uShade);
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
