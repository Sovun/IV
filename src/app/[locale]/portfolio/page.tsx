import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { allSections } from '@/lib/gallery'
import Gallery from '@/components/Gallery'
import Tabs from '@/components/Tabs'
import Request from '@/components/Request'
import CallBar from '@/components/CallBar'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const isUA = locale === 'ua'
  return {
    title: isUA ? 'Роботи | Іволга, меблі на замовлення в Одесі' : 'Work | Ivolga custom furniture, Odessa',
    description: isUA
      ? 'Усі роботи майстерні «Іволга»: кухні, кабінети, шафи та спальні, ванні та сауни, декор інтер\'єру, двері, столи, сходи. Одеса.'
      : 'All the work of the Ivolga workshop: kitchens, studies, wardrobes and bedrooms, bathrooms and saunas, interior décor, doors, tables, stairs. Odessa.',
    alternates: {
      canonical: `/${locale}/portfolio`,
      languages: { 'uk': '/ua/portfolio', 'en': '/en/portfolio', 'x-default': '/ua/portfolio' },
    },
  }
}

export default async function PortfolioPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'portfolio' })
  const lists = allSections().map(s => s.photos)
  // deal the sections out in turn, each round from another one, so no two neighbours are of a kind
  const mixed = Array.from({ length: Math.max(...lists.map(l => l.length)) }, (_, i) => lists.flatMap((_, k) => lists[(k + i * 3) % lists.length][i] ?? [])).flat()

  return (
    <>
      <div className="index">
        <h1>{t('title')}</h1>
        <Tabs locale={locale} />
        <h2 className="sr">{t('count', { count: mixed.length })}</h2>
        <Gallery photos={mixed} first={18} />
      </div>
      <Request />
      <CallBar />
    </>
  )
}
