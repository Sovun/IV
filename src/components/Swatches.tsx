'use client'
import { useTranslations } from 'next-intl'
import { FINISH_IDS, setFinish, useFinish } from '@/lib/finish'

// Four sample boards standing on the worktop. Picking one refinishes every front on the site.
export default function Swatches() {
  const t = useTranslations('finish')
  const now = useFinish()
  return (
    <div className="swatches" role="group" aria-label={t('label')}>
      {FINISH_IDS.map(id => (
        <button key={id} type="button" className={`swatch swatch--${id}`} aria-pressed={now === id} aria-label={t(id)} title={t(id)} onClick={() => setFinish(id)} />
      ))}
      <span className="swatches__name" aria-hidden="true">{t(now)}</span>
    </div>
  )
}
