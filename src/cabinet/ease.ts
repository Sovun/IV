// A soft-close hinge: the door falls shut quickly, the damper catches it over the last few degrees.
export function softClose(t: number) {
  if (t < 0.45) { const k = t / 0.45; return 0.86 * k * k * (3 - 2 * k) }
  const k = (t - 0.45) / 0.55
  return 0.86 + 0.14 * (1 - Math.pow(1 - k, 3))
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
