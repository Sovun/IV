import { getTranslations } from 'next-intl/server'
import { SECTIONS } from '@/lib/sections'

export default async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'footer' })
  const c = await getTranslations({ locale, namespace: 'categories' })
  return (
    <footer className="foot">
      <div className="foot__in">
        <nav aria-label={t('nav')}>
          {SECTIONS.map(s => <a key={s.slug} href={`/${locale}/portfolio/${s.slug}`}>{c(s.key)}</a>)}
        </nav>
        <p>{t('copyright', { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  )
}
