import { getLocale, getTranslations } from 'next-intl/server'

export default async function NotFound() {
  const locale = await getLocale()
  const t = await getTranslations('notfound')
  return (
    <section className="empty">
      <title>{t('meta_title')}</title>
      <link rel="preload" as="image" href="/wood/honey.webp" media="(prefers-reduced-motion: no-preference)" />
      <div className="empty__box" aria-hidden="true"><div className="empty__door" /></div>
      <div className="empty__text">
        <h1>{t('title')}</h1>
        <p>{t('text')}</p>
        <a className="btn" href={`/${locale}/portfolio`}><span className="btn__face">{t('link')}</span><span className="btn__face" aria-hidden="true">{t('link')}</span></a>
      </div>
    </section>
  )
}
