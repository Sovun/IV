export interface Question { q: string; a: string }

// Questions that fold, one open at a time, and the same questions for search engines.
export default function Faq({ items }: { items: Question[] }) {
  const schema = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: items.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  return (
    <div className="faq">
      {items.map((f, i) => (
        <details key={f.q} name="faq" open={i === 0}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    </div>
  )
}
