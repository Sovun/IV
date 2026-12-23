'use client'
import { useSyncExternalStore } from 'react'
import type { Photo } from './gallery'

// The photo a visitor pointed at with "I want one like this". The request form shows it and adds its link
// to the message.
let current: Photo | null = null
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export function setWish(photo: Photo | null) { current = photo; listeners.forEach(l => l()) }
export const useWish = () => useSyncExternalStore(subscribe, () => current, () => null)
