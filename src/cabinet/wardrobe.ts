// The wardrobe of the process section, in centimetres. The 3D piece and its drawing are both built from this,
// so every figure on the sheet is a true one.
export const W = 240, H = 232, D = 60, T = 2.6, FOOT = 8      // carcass, board thickness, plinth
export const BAY = 41                                         // from the axis to the middle of a partition
export const SHELF = 2
export const SHELVES = { left: [186], mid: [100, 134, 168, 200], right: [48, 96, 144, 192] }     // centres, above the plinth
export const GAP = 0.4                                        // the joint between two fronts
export const DRAWER = { n: 3, h: 33.2, step: 33.2 + GAP }     // the lowest one ends level with the doors, the top one covers the shelf
export const DOOR = W / 2 - BAY - GAP / 2, FRONT = 2.4
export const VENEER_SHEET: [number, number] = [W, FOOT + H]   // one sheet of veneer covers the whole front, so nothing on it repeats
export const GRIP = { off: 1.8, t: 1 }                        // a bar handle: air behind it, thickness
export const RAIL = 177
export const NICHE = { w: W + 2, h: FOOT + H + 1 }
export const LEVEL = 100                                      // the laser line: one metre above the floor
export const SOCKET = { x: 62, y: 30, cut: 9.6 }              // on the wall, and the opening left for it in the back panel

/** The sheet around the front view: all three views, two for a low window, the front alone for a phone. */
export const SHEET = {
  full: { l: -176, r: 262, t: 268, b: -212 },
  wide: { l: -176, r: 262, t: 268, b: -70 },
  compact: { l: -154, r: 148, t: 254, b: -68 },
}
export type Sheet = keyof typeof SHEET
