import fs from 'fs'
import path from 'path'
import { type CategoryKey } from './categories'
import { PHOTO_ALTS } from './photoAlts'
import { SECTIONS, type Section } from './sections'
import sizes from './photos.json'

export interface Photo {
  id: string
  src: string
  category: CategoryKey
  alt?: [en: string, ua: string]   // what the photo shows; see photoAlts.ts
  width: number
  height: number
  color: string                    // average colour, shown until the photo arrives
}

const SIZES = sizes as unknown as Record<string, [number, number, string]>

export function photo(src: string): Photo {
  const [width, height, color] = SIZES[src] ?? [3, 2, '#d8d9d4']
  const id = src.replace('/gallery/', '')
  return { id, src, category: id.split('/')[0] as CategoryKey, alt: PHOTO_ALTS[id], width, height, color }
}

// The strongest photos of each section, in the order they are shown. Every other photo in the folder
// follows them. Edit these lists to change what a visitor sees first.
const FIRST: Record<CategoryKey, string[]> = {
  Kitchens: ['DSC_5405', 'DSC_5404', 'DSC_5393', 'ig_CmMbBiWo02t', 'DSC_5412', 'DSC_5403', 'ig_C0Ussm8IY5W', 'DSC_5409', 'ig_CgPaffJIQei'],
  Wardrobes_and_Bedroom: ['DSC_5338', 'DSC_5328', 'DSC_5417', 'DSC_5359', 'ig_CuhktvHoMBY', 'DSC_5330', 'DSC_5415', 'DSC_5332', 'ig_CiOwNDkI_Uu'],
  Doors: ['DSC_5370', 'DSC_5366', 'DSC_5377', 'ig_CkltvfHIdC5', 'ig_Ck8nWxqIwn5', 'ig_CpMVHQeoGy1'],
  Stairs: ['ig_Cm109A6otIA', 'cover_CliKT2fIYl1', 'DSC_5373', 'ig_ClYylT2oa5t', 'DSC_5375', 'ig_CrgwMmkoYpv', 'ig_ClWpVL6IW9j', 'ig_C1_-4dzIV0q'],
  Tables: ['ig_CuZ6QeSIs-Q', 'cover_Cuvqd9qo_hh', 'ig_CuuTtPvI7KB', 'ig_DQG9xWICM4l', 'ig_CkEJLFxIqQ3'],
  Study: ['ig_Cg4drBXIW_E', 'cover_DOvx5msiILd', 'ig_Cg7X0h-oKE_', 'ig_C660oHaIdX9'],
  Bathroom_and_Sauna: ['DSC_5367', 'DSC_5389', 'DSC_5388', 'ig_CztF96rINHY', 'DSC_5379', 'ig_Cpw2m2AIdJP', 'ig_CghwppToVb_', 'DSC_5386'],
  Interior_Decorations: ['DSC_5346', 'ig_DN21AlZUIx2', 'DSC_5365', 'ig_CgMoQWjIcQa', 'DSC_5344', 'ig_Cuj1_GPoTuf', 'DSC_5363', 'ig_DQt1sqGCDQB', 'ig_CgjuKYUoEVP'],
}

// The same file saved twice under two names: shown once.
const DUPLICATES = new Set(['ig_ClwSt-6o_Wu', 'ig_Cp5gn9DILNy'])

const stem = (f: string) => f.replace(/\.[^.]+$/, '')

export function sectionPhotos(section: Section): Photo[] {
  const dir = path.join(process.cwd(), 'public', 'gallery', section.key)
  if (!fs.existsSync(dir)) return []
  const first = FIRST[section.key]
  const rank = (f: string) => { const i = first.indexOf(stem(f)); return i < 0 ? first.length : i }
  return fs.readdirSync(dir)
    .filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !DUPLICATES.has(stem(f)))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map(f => photo(`/gallery/${section.key}/${f}`))
}

export const allSections = () => SECTIONS.map(section => ({ section, photos: sectionPhotos(section) }))

// Selected works on the home page: one photo per project. `area` places it on the wall (globals.css); `detail` is a
// close-up of the same piece from the same section, `at` the part of it to show,
// `zoom` how much closer to come to it.
export const SELECTED: { src: string; area: string; detail?: { src: string; at: string; zoom?: number } }[] = [
  { src: '/gallery/Stairs/cover_CliKT2fIYl1.jpg',               area: 'a', detail: { src: '/gallery/Stairs/ig_ClYylT2oa5t.jpg', at: '52% 50%' } },
  { src: '/gallery/Interior_Decorations/DSC_5346.JPG',          area: 'b' },
  { src: '/gallery/Bathroom_and_Sauna/DSC_5389.JPG',            area: 'c' },
  { src: '/gallery/Wardrobes_and_Bedroom/DSC_5338.JPG',         area: 'd', detail: { src: '/gallery/Wardrobes_and_Bedroom/DSC_5340.JPG', at: '50% 100%' } },
  { src: '/gallery/Kitchens/DSC_5412.JPG',                      area: 'e' },
  { src: '/gallery/Interior_Decorations/ig_DN21AlZUIx2.jpg',    area: 'g', detail: { src: '/gallery/Interior_Decorations/ig_DKHprONoU0D.jpg', at: '18% 61%', zoom: 2.2 } },
  { src: '/gallery/Tables/cover_Cuvqd9qo_hh.jpg',               area: 'h' },
  { src: '/gallery/Doors/DSC_5370.JPG',                         area: 'f' },
]
