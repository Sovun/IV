import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { photo, sectionPhotos } from '@/lib/gallery'
import { SECTIONS, sectionBySlug } from '@/lib/sections'
import { sectionText, tie } from '@/lib/sectionText'
import { SITE_URL } from '@/lib/site'
import Gallery from '@/components/Gallery'
import Tabs from '@/components/Tabs'
import Request from '@/components/Request'
import CallBar from '@/components/CallBar'
import Faq from '@/components/Faq'

type Params = { params: Promise<{ locale: string; section: string }> }

export const generateStaticParams = () => routing.locales.flatMap(locale => SECTIONS.map(s => ({ locale, section: s.slug })))

// Search phrases people use for each section, from SEO.md
const SEO: Record<string, { ua: [string, string]; en: [string, string] }> = {
  kitchens:  { ua: ['Кухні на замовлення в Одесі', 'Кухні з дерева під розмір: проєкт, виготовлення і монтаж.'], en: ['Custom kitchens in Odessa', 'Wood kitchens made to measure: design, making and fitting.'] },
  wardrobes: { ua: ['Шафи та гардеробні на замовлення в Одесі', 'Шафи до стелі, гардеробні та меблі для спальні під розмір.'], en: ['Custom wardrobes and bedrooms in Odessa', 'Floor-to-ceiling wardrobes, dressing rooms and bedroom furniture made to measure.'] },
  doors:     { ua: ['Двері на замовлення в Одесі', 'Міжкімнатні двері з дерева, скла та дзеркала, зокрема від підлоги до стелі.'], en: ['Custom doors in Odessa', 'Interior doors in wood, glass and mirror, full-height ones included.'] },
  stairs:    { ua: ['Сходи з дерева на замовлення в Одесі', 'Прямі, вигнуті та гвинтові сходи з дерев\'яними сходинками і поручнями.'], en: ['Custom wooden stairs in Odessa', 'Straight, curved and winding stairs with wooden treads and handrails.'] },
  tables:    { ua: ['Столи на замовлення в Одесі', 'Обідні, письмові та журнальні столи з масиву і шпону.'], en: ['Custom tables in Odessa', 'Dining tables, desks and side tables in solid wood and veneer.'] },
  studies:   { ua: ['Меблі для кабінету на замовлення в Одесі', 'Робочі столи, бібліотеки і стелажі для дому та офісу.'], en: ['Custom study furniture in Odessa', 'Desks, libraries and shelving for homes and offices.'] },
  bathrooms: { ua: ['Меблі для ванної та сауни на замовлення в Одесі', 'Підвісні тумби, дзеркала і сауни з дерева.'], en: ['Custom bathroom furniture and saunas in Odessa', 'Wall-hung vanities, mirrors and wooden saunas.'] },
  decor:     { ua: ['Декор інтер\'єру на замовлення в Одесі', 'Стінові панелі, стелажі, буфети та меблі для ресторанів.'], en: ['Custom interior décor in Odessa', 'Wall panels, shelving, dressers and restaurant furniture.'] },
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, section } = await params
  const seo = SEO[section]?.[locale === 'ua' ? 'ua' : 'en']
  if (!seo) return {}
  const name = locale === 'ua' ? 'Іволга' : 'Ivolga'
  return {
    title: `${seo[0]} | ${name}`,
    description: `${seo[1]} ${locale === 'ua' ? 'Майстерня «Іволга», Одеса, з 2003 року.' : 'Ivolga workshop, Odessa, since 2003.'}`,
    alternates: {
      canonical: `/${locale}/portfolio/${section}`,
      languages: { 'uk': `/ua/portfolio/${section}`, 'en': `/en/portfolio/${section}`, 'x-default': `/ua/portfolio/${section}` },
    },
    openGraph: { title: seo[0], description: seo[1], images: [{ url: sectionBySlug(section)!.lead }], siteName: name, type: 'website' },
  }
}

export default async function SectionPage({ params }: Params) {
  const { locale, section: slug } = await params
  setRequestLocale(locale)
  const section = sectionBySlug(slug)
  if (!section) notFound()
  const t = await getTranslations({ locale })
  const ua = locale === 'ua'
  const [title, summary] = SEO[slug][ua ? 'ua' : 'en']
  const text = sectionText(slug, locale)
  const set = ua ? tie : (s: string) => s
  const photos = sectionPhotos(section)
  const next = SECTIONS[(SECTIONS.indexOf(section) + 1) % SECTIONS.length]

  const url = `${SITE_URL}/${locale}/portfolio/${slug}`
  const schema = [
    {
      '@context': 'https://schema.org', '@type': 'Service', name: title, description: text.intro.join(' '), serviceType: title, url,
      image: `${SITE_URL}${section.lead}`, provider: { '@id': `${SITE_URL}/#workshop` }, areaServed: { '@type': 'City', name: ua ? 'Одеса' : 'Odessa' },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [[ua ? 'Іволга' : 'Ivolga', `${SITE_URL}/${locale}`], [t('portfolio.title'), `${SITE_URL}/${locale}/portfolio`], [t(`categories.${section.key}`), url]]
        .map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    },
  ]

  return (
    <>
      <header className="lead" data-lead>
        <div className="lead__photo"><Image src={section.lead} alt="" fill sizes="100vw" loading="eager" fetchPriority="high" /></div>
        <div className="lead__text">
          <h1>{set(title)}</h1>
          <p>{set(summary)}</p>
        </div>
      </header>
      <div className="index index--section">
        <Tabs locale={locale} current={slug} />
        <h2 className="sr">{t('portfolio.count', { count: photos.length })}</h2>
        <Gallery photos={photos} first={photos.length > 12 ? 9 : 12} />
      </div>
      <section className="about">
        <div className="about__what">
          <div>
            <h2>{t('section.make')}</h2>
            {text.intro.map(p => <p key={p}>{set(p)}</p>)}
          </div>
          <ul>{text.make.map(m => <li key={m}>{set(m)}</li>)}</ul>
        </div>
        <h2>{t('section.cases')}</h2>
        <ul className="cases">
          {text.cases.map(c => {
            const p = photo(`/gallery/${c.photo}`)
            return (
              <li key={c.photo} style={{ '--ratio': p.width / p.height } as React.CSSProperties}>
                <div className="cases__photo" style={{ backgroundColor: p.color }}>
                  <Image src={p.src} alt={p.alt?.[ua ? 1 : 0] ?? c.title} fill sizes="(min-width: 1100px) 40vw, (min-width: 640px) 45vw, 94vw" />
                </div>
                <div>
                  <h3>{set(c.title)}</h3>
                  <p>{set(c.text)}</p>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="about__how">
          <div>
            <h3>{t('section.wood')}</h3>
            <p>{set(text.wood)}</p>
            <h3>{t('section.price')}</h3>
            <p>{set(text.price)}</p>
            <h3>{t('section.time')}</h3>
            <p>{t('section.time_text')}</p>
            <h3>{t('section.how')}</h3>
            <p>{t('section.how_text')}</p>
            <a className="link" href={`/${locale}#process`}>{t('section.how_link')}</a>
          </div>
          <div>
            <h2>{t('section.faq')}</h2>
            <Faq items={text.faq.map(f => ({ q: set(f.q), a: set(f.a) }))} />
          </div>
        </div>
      </section>
      <Request want={section.key} />
      <a className="next" href={`/${locale}/portfolio/${next.slug}`} data-step={next.lead}>
        <span className="next__photo" data-photo><Image src={next.lead} alt="" fill sizes="100vw" /></span>
        <span className="next__name">{t('portfolio.next', { name: t(`categories.${next.key}`) })}</span>
      </a>
      <CallBar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    </>
  )
}
