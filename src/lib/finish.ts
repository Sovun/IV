'use client'
import { useSyncExternalStore } from 'react'

// The finish the visitor picked for the cabinet. Everything made of "wood" on the site follows it.
export type FinishId = 'honey' | 'dark' | 'green' | 'white'

export interface Finish {
  id: FinishId
  map: string | null           // veneer photographed from the workshop's own pieces
  size: [number, number]       // one repeat of the veneer, in px of the cabinet
  color: string                // tint over the veneer, or the paint itself
  label: string                // colour of the text printed on a closed front
}

export const FINISHES: Record<FinishId, Finish> = {
  honey: { id: 'honey', map: '/wood/honey.webp', size: [1060, 530], color: '#fff5df', label: '#1A1C19' },
  dark:  { id: 'dark',  map: '/wood/dark.webp',  size: [270, 720],  color: '#ffffff', label: '#ffffff' },
  green: { id: 'green', map: null,               size: [100, 100],  color: '#215242', label: '#ffffff' },
  white: { id: 'white', map: null,               size: [100, 100],  color: '#d9dad4', label: '#1A1C19' },
}
export const FINISH_IDS = Object.keys(FINISHES) as FinishId[]

let current: FinishId = 'honey'
const listeners = new Set<() => void>()

export const getFinish = () => current
export function setFinish(id: FinishId) {
  if (id === current) return
  current = id
  document.documentElement.dataset.finish = id
  listeners.forEach(l => l())
}
export function onFinish(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } }
export const useFinish = () => useSyncExternalStore(onFinish, getFinish, () => 'honey' as FinishId)
