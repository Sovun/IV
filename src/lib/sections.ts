import type { CategoryKey } from './categories'

// The eight sections of the site: their address, their lead photo, and the front that hides them in
// the hero cabinet. The front's place in the cabinet is set by the grid areas in globals.css.
//   niche  open, no front        left / right  a door hinged on that side
//   pair   two doors             up / down     a flap hinged along the top / bottom edge
export type Front = 'niche' | 'left' | 'right' | 'pair' | 'up' | 'down'

export interface Section {
  key: CategoryKey
  slug: string
  front: Front
  rest: number        // how far the front stands open at rest, 0 to 1; on a phone, with no pointer to open it, all stand open
  lead: string        // /public/lead: the photo in the compartment and at the top of the section page
}

export const SECTIONS: Section[] = [
  { key: 'Kitchens',              slug: 'kitchens',  front: 'niche', rest: 1,    lead: '/lead/kitchens.jpg' },
  { key: 'Wardrobes_and_Bedroom', slug: 'wardrobes', front: 'pair',  rest: 0.82,   lead: '/lead/wardrobes.jpg' },
  { key: 'Doors',                 slug: 'doors',     front: 'right', rest: 0.82, lead: '/lead/doors.jpg' },
  { key: 'Stairs',                slug: 'stairs',    front: 'niche', rest: 1,    lead: '/lead/stairs.jpg' },
  { key: 'Tables',                slug: 'tables',    front: 'down',  rest: 0.82,   lead: '/lead/tables.jpg' },
  { key: 'Study',                 slug: 'studies',   front: 'right', rest: 0.26,   lead: '/lead/studies.jpg' },
  { key: 'Bathroom_and_Sauna',    slug: 'bathrooms', front: 'down',  rest: 0.82, lead: '/lead/bathrooms.jpg' },
  { key: 'Interior_Decorations',  slug: 'decor',     front: 'up',    rest: 0.82, lead: '/lead/decor.jpg' },
]

export const sectionBySlug = (slug: string) => SECTIONS.find(s => s.slug === slug)
export const sectionByKey = (key: CategoryKey) => SECTIONS.find(s => s.key === key)!
