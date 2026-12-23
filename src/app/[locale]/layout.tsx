import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Motion from '@/motion/Motion'
import { commissioner } from '../fonts'
import { SITE_URL } from '@/lib/site'
import './globals.css'

// Only these reach the browser; the rest of the copy is rendered on the server.
const CLIENT_MESSAGES = ['nav', 'finish', 'request', 'portfolio'] as const

export const generateStaticParams = () => routing.locales.map(locale => ({ locale }))

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const isUA = locale === 'ua'
  return {
    metadataBase: new URL(SITE_URL),
    title: isUA
      ? 'Іволга | Меблі на замовлення в Одесі'
      : 'Ivolga | Custom Furniture in Odessa, Ukraine',
    description: isUA
      ? 'Іволга: майстерня меблів на замовлення в Одесі, з 2003 року. Кухні, шафи, двері, сходи, столи, декор для ресторанів. Телефон: +380977939401'
      : 'Ivolga: custom furniture workshop in Odessa, Ukraine, since 2003. Kitchens, wardrobes, doors, stairs, tables, restaurant décor. Call: +380977939401',
    // Russian search terms ride along on both locales: many people in Odessa search in Russian,
    // but the interface stays Ukrainian and English.
    keywords: [
      ...(isUA
        ? ['Іволга', 'меблі на замовлення Одеса', 'кухня на замовлення Одеса', 'шафа на замовлення Одеса', 'гардеробна на замовлення Одеса', 'столярні вироби Одеса', 'меблі з дерева Одеса', 'сходи з дерева Одеса']
        : ['Ivolga', 'custom furniture Odessa', 'bespoke furniture Ukraine', 'custom kitchen Odessa', 'handmade furniture Ukraine', 'wood furniture Odessa']),
      ...RU_KEYWORDS,
    ],
    alternates: {
      canonical: `/${locale}`,
      languages: { 'uk': '/ua', 'en': '/en', 'x-default': '/ua' },
    },
    openGraph: {
      title: isUA ? 'Іволга: меблі на замовлення' : 'Ivolga: custom furniture',
      siteName: isUA ? 'Іволга' : 'Ivolga',
      images: [{ url: isUA ? '/og-ua.jpg' : '/og-en.jpg', width: 1200, height: 630, alt: isUA ? 'Іволга: меблі під ваш розмір' : 'Ivolga: furniture built to fit you' }],
      description: isUA ? 'Меблі під ваш розмір. Одеса, з 2003 року.' : 'Furniture built to fit you. Odessa, since 2003.',
      locale: isUA ? 'uk_UA' : 'en_US',
      type: 'website',
    },
  }
}

const RU_KEYWORDS = [
  'Иволга', 'мебель на заказ Одесса', 'изготовление мебели на заказ Одесса', 'кухня на заказ Одесса',
  'шкаф купе на заказ Одесса', 'гардеробная на заказ Одесса', 'столярная мастерская Одесса', 'мебель из дерева Одесса',
]

// What the workshop makes, in English, Ukrainian and Russian, for the offer catalog below
const SERVICES = [
  ['Custom kitchens',            'Кухні на замовлення',          'Кухни на заказ'],
  ['Custom doors',               'Двері на замовлення',          'Двери на заказ'],
  ['Custom tables',              'Столи на замовлення',          'Столы на заказ'],
  ['Custom bedroom furniture',   'Спальні на замовлення',        'Спальни на заказ'],
  ['Custom wardrobes',           'Шафи на замовлення',           'Шкафы на заказ'],
  ['Custom wooden stairs',       'Сходи з дерева на замовлення', 'Лестницы из дерева на заказ'],
  ['Custom study furniture',     'Меблі для кабінету на замовлення', 'Мебель для кабинета на заказ'],
  ['Custom bathroom furniture and saunas', 'Меблі для ванної та сауни на замовлення', 'Мебель для ванной и сауны на заказ'],
  ['Custom interior décor',      'Декор інтер’єру на замовлення', 'Декор интерьера на заказ'],
]

const schemaOrg = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'FurnitureStore'],
  '@id': `${SITE_URL}/#workshop`,
  name: 'Ivolga',
  alternateName: ['Іволга', 'Иволга', 'Ivolga Custom Furniture', 'Іволга Меблі на замовлення', 'Иволга Мебель на заказ'],
  description: 'Ivolga is a custom furniture workshop in Odessa, Ukraine, with a team of professional craftsmen. It designs and makes furniture to order: kitchens, doors, tables, bedrooms, wardrobes and stairs, plus restaurant décor, from practically any wood, with modern hardware and Italian lacquer and paint finishes. Works with interior designers and architecture studios.',
  knowsAbout: ['Custom furniture manufacturing', 'Joinery', 'Wood furniture', 'Interior design'],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Custom furniture manufacturing',
    itemListElement: SERVICES.map(([en, uk, ru]) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: en, alternateName: [uk, ru], serviceType: 'Custom furniture manufacturing', areaServed: 'Odessa, Ukraine' },
    })),
  },
  foundingDate: '2003',
  founder: {
    '@type': 'Person',
    name: 'Igor Vasylkov',
    alternateName: ['Ігор Васильков', 'Игорь Васильков'],
    jobTitle: 'Owner and Managing Director',
  },
  url: SITE_URL,
  logo: `${SITE_URL}/logo/ivolga-logo.jpg`,
  image: `${SITE_URL}/logo/ivolga-og.jpg`,
  telephone: '+380977939401',
  email: 'ive@ukr.net',
  sameAs: ['https://www.instagram.com/igorvasylkov/'],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Odessa',
    addressCountry: 'UA',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 46.4825,
    longitude: 30.7233,
  },
  areaServed: { '@type': 'City', name: 'Odessa' },
  priceRange: '$$',
  openingHours: 'Mo-Sa 09:00-19:00',
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  if (!routing.locales.includes(locale as 'ua' | 'en')) {
    notFound()
  }

  setRequestLocale(locale)
  const all = await getMessages({ locale })
  const messages = Object.fromEntries(CLIENT_MESSAGES.map(k => [k, all[k]]))
  const t = await getTranslations({ locale, namespace: 'nav' })

  return (
    // suppressHydrationWarning: the script below and browser extensions touch these two elements first
    <html lang={locale === 'ua' ? 'uk' : 'en'} className={commissioner.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.add('motion')" }} />
        <link rel="alternate" type="text/markdown" href="/llms.txt" title="llms.txt" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }} />
      </head>
      <body suppressHydrationWarning>
        <a className="skip" href="#main">{t('skip')}</a>
        <NextIntlClientProvider messages={messages}>
          <Header />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer locale={locale} />
        </NextIntlClientProvider>
        <div id="veil" aria-hidden="true" />
        <Motion />
      </body>
    </html>
  )
}
