import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { sectionPhotos } from '@/lib/gallery'
import { SECTIONS, sectionBySlug } from '@/lib/sections'
import Gallery from '@/components/Gallery'
import Tabs from '@/components/Tabs'
import Request from '@/components/Request'
import CallBar from '@/components/CallBar'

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
  const photos = sectionPhotos(section)
  const next = SECTIONS[(SECTIONS.indexOf(section) + 1) % SECTIONS.length]

  return (
    <>
      <header className="lead" data-lead>
        <div className="lead__photo"><Image src={section.lead} alt="" fill sizes="100vw" loading="eager" fetchPriority="high" /></div>
        <div className="lead__text">
          <h1>{t(`categories.${section.key}`)}</h1>
          <p>{SEO[slug][locale === 'ua' ? 'ua' : 'en'][1]}</p>
        </div>
      </header>
      <div className="index index--section">
        <Tabs locale={locale} current={slug} />
        <h2 className="sr">{t('portfolio.count', { count: photos.length })}</h2>
        <Gallery photos={photos} first={photos.length > 12 ? 9 : 12} />
      </div>
      <Request want={section.key} />
      <a className="next" href={`/${locale}/portfolio/${next.slug}`} data-step={next.lead}>
        <span className="next__photo" data-photo><Image src={next.lead} alt="" fill sizes="100vw" /></span>
        <span className="next__name">{t('portfolio.next', { name: t(`categories.${next.key}`) })}</span>
      </a>
      <CallBar />
    </>
  )
}
