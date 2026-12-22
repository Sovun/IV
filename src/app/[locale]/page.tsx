import Image from 'next/image'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { allSections, photo, SELECTED } from '@/lib/gallery'
import { PHOTO_ALTS } from '@/lib/photoAlts'
import Hero from '@/components/Hero'
import Works from '@/components/Works'
import Process from '@/components/Process'
import Request from '@/components/Request'
import CallBar from '@/components/CallBar'

// What each lead photo shows, taken from the gallery descriptions.
const LEAD_ALT: Record<string, string> = {
  kitchens: 'Kitchens/DSC_5392.JPG', wardrobes: 'Wardrobes_and_Bedroom/DSC_5338.JPG', doors: 'Doors/DSC_5370.JPG',
  stairs: 'Stairs/ig_Cm109A6otIA.jpg', tables: 'Tables/ig_CuZ6QeSIs-Q.jpg', studies: 'Study/ig_Cg4drBXIW_E.jpg',
  bathrooms: 'Bathroom_and_Sauna/DSC_5367.JPG', decor: 'Interior_Decorations/ig_DN21AlZUIx2.jpg',
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale })
  const n = locale === 'ua' ? 1 : 0
  const sections = allSections()
  const faq = t.raw('faq') as { q: string; a: string }[]
  const alt = (slug: string) => PHOTO_ALTS[LEAD_ALT[slug]][n]

  const faqSchema = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }

  return (
    <>
      <Hero
        items={sections.map(({ section }) => ({ section, href: `/${locale}/portfolio/${section.slug}`, label: t(`categories.${section.key}`), alt: alt(section.slug) }))}
        title={[t('home.title_1'), t('home.title_2')]}
        lede={t('home.lede')}
        cta={t('home.cta')} ctaHref="#contact"
        more={t('home.more')}
        fit={t('home.fit')}
        room={{ caption: t('home.room_caption'), link: t('home.room_link'), alt: alt('kitchens') }}
      />

      <section className="works" id="works" tabIndex={-1}>
        <header className="works__head">
          <h2>{t('home.works_title')}</h2>
          <a className="link" href={`/${locale}/portfolio`}>{t('home.works_all')}</a>
        </header>
        <Works
          want={t('portfolio.want')}
          works={SELECTED.map(({ src, area, hinge }) => ({ photo: photo(src), area, hinge, caption: t(`captions.${area}`) }))}
        />
      </section>

      <Process
        title={t('home.process_title')}
        steps={[1, 2, 3, 4].map(i => ({ title: t(`home.step_${i}`), text: t(`home.step_${i}_text`) }))}
        words={t.raw('sheet')}
      />

      <section className="workshop" id="workshop" tabIndex={-1}>
        <figure>
          <Image src="/igor-portrait.jpg" alt={t('home.workshop_alt')} width={819} height={1024} sizes="(min-width: 900px) 34vw, 94vw" />
          <figcaption>{t('home.workshop_who')}</figcaption>
        </figure>
        <div className="workshop__text">
          <h2>{t('home.workshop_title')}</h2>
          <p>{t('home.workshop_text')}</p>
          <h3>{t('home.faq_title')}</h3>
          <div className="faq">
            {faq.map((f, i) => (
              <details key={f.q} name="faq" open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Request />
      <CallBar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }} />
    </>
  )
}
