import { getTranslations } from 'next-intl/server'
import { SECTIONS } from '@/lib/sections'

export default async function Tabs({ locale, current }: { locale: string; current?: string }) {
  const t = await getTranslations({ locale, namespace: 'categories' })
  const p = await getTranslations({ locale, namespace: 'portfolio' })
  const tab = (href: string, label: string, here: boolean) => <a key={href} href={href} aria-current={here ? 'page' : undefined}>{label}</a>
  return (
    <nav className="tabs" aria-label={p('sections')}>
      {tab(`/${locale}/portfolio`, p('all'), !current)}
      {SECTIONS.map(s => tab(`/${locale}/portfolio/${s.slug}`, t(s.key), current === s.slug))}
    </nav>
  )
}
