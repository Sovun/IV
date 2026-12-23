'use client'
import { useSyncExternalStore } from 'react'

// The finish the visitor picked for the cabinet. Everything made of "wood" on the site follows it.
export type FinishId = 'oak' | 'dark' | 'green' | 'white'

export interface Finish {
  id: FinishId
  map: string | null           // oak is drawn (scripts/oak.mjs); the dark veneer is photographed from the workshop's own piece
  size: [number, number]       // one repeat of the veneer, in px of the cabinet
  sheet?: string               // tint over the whole sheet of oak the process wardrobe is cut from
  color: string                // tint over the veneer, or the paint itself
  label: string                // colour of the text printed on a closed front
  glaze: number                // how dark the patina settles in the profile, 0 to 1
}

/** A scan of one real sheet of oak veneer, leaf by leaf from the same log: neighbours are alike, no two are the same. */
export const SHEET = '/wood/oak-sheet.webp'

export const FINISHES: Record<FinishId, Finish> = {
  oak:   { id: 'oak',   map: '/wood/oak.webp',   size: [640, 828],  color: '#f3e0c3', label: '#1A1C19', glaze: 0.85, sheet: '#ffffff' },
  dark:  { id: 'dark',  map: '/wood/dark.webp',  size: [270, 720],  color: '#ffffff', label: '#ffffff', glaze: 0.7, sheet: '#a57a72' },
  green: { id: 'green', map: null,               size: [100, 100],  color: '#215242', label: '#ffffff', glaze: 0.5 },
  white: { id: 'white', map: null,               size: [100, 100],  color: '#d9dad4', label: '#1A1C19', glaze: 0.3 },
}
export const FINISH_IDS = Object.keys(FINISHES) as FinishId[]

let current: FinishId = 'oak'
const listeners = new Set<() => void>()

export const getFinish = () => current
export function setFinish(id: FinishId) {
  if (id === current) return
  current = id
  document.documentElement.dataset.finish = id
  listeners.forEach(l => l())
}
export function onFinish(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } }
export const useFinish = () => useSyncExternalStore(onFinish, getFinish, () => 'oak' as FinishId)
