'use client'
import Image from 'next/image'
import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { CategoryKey } from '@/lib/categories'
import { SECTIONS } from '@/lib/sections'
import { setWish, useWish } from '@/lib/wish'
import { EMAIL, INSTAGRAM, PHONE, PHONE_FMT, TELEGRAM, useWorkshopNow } from '@/lib/workshop'
import { InstagramIcon, MailIcon, TelegramIcon } from './icons'

// Pick a piece and the first line writes itself; anything else goes below it. The message opens
// as a draft in the visitor's own Telegram or mail. The site sends and stores nothing.
export default function Request({ want }: { want?: CategoryKey }) {
  const t = useTranslations('request')
  const tc = useTranslations('request.items')
  const wish = useWish()
  const ua = useLocale() === 'ua'
  const now = useWorkshopNow()
  const [picked, setPicked] = useState<CategoryKey | null>(want ?? null)
  const [note, setNote] = useState('')

  const item = picked ?? wish?.category ?? null
  const line = `${t('hello')} ${item ? t('want', { item: tc(item) }) : t('want_open')}`
  const message = [line, note.trim(), wish && t('wish', { url: encodeURI(wish.src) })].filter(Boolean).join('\n')
  // the photo's address becomes a full link in the browser, where the site's own address is known
  const q = encodeURIComponent(wish ? message.replace(encodeURI(wish.src), location.origin + encodeURI(wish.src)) : message)

  return (
    <section className="request" id="contact" tabIndex={-1}>
      <div className="request__in">
        <div className="request__form">
          <h2>{t('title')}</h2>
          <fieldset>
            <legend>{t('item_label')}</legend>
            <div className="chips">
              {SECTIONS.map(s => (
                <label key={s.key} className="chip">
                  <input type="radio" name="item" value={s.slug} checked={item === s.key} onChange={() => setPicked(s.key)} />
                  <span>{tc(`${s.key}_chip`)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="request__message">
            <p aria-live="polite">{line}</p>
            {wish && (
              <p className="request__wish">
                <Image src={wish.src} alt="" width={96} height={72} sizes="96px" />
                <span>{wish.alt?.[ua ? 1 : 0]}</span>
                <button type="button" className="link link--light" onClick={() => setWish(null)}>{t('wish_remove')}</button>
              </p>
            )}
            <textarea rows={2} value={note} onChange={e => setNote(e.target.value)} aria-label={t('note')} placeholder={t('note')} />
          </div>
          <div className="actions">
            <a className="btn btn--light" href={`${TELEGRAM}?text=${q}`} target="_blank" rel="noopener">
              <span className="btn__face"><TelegramIcon />{t('telegram')}</span>
              <span className="btn__face" aria-hidden="true"><TelegramIcon />{t('telegram')}</span>
            </a>
            <a className="link link--light" href={`mailto:${EMAIL}?subject=${encodeURIComponent(t('subject'))}&body=${q}`}>{t('email')}</a>
          </div>
        </div>

        <div className="request__direct">
          <p className="request__now" data-open={now?.open || undefined}>
            {now ? (now.open ? t('open', { time: '19:00' }) : t(`closed_${now.next ?? 'tomorrow'}`, { time: '9:00' })) : t('hours')}
          </p>
          <a className="request__phone" href={`tel:${PHONE}`}>{PHONE_FMT}</a>
          <p className="request__who">{t('who')}</p>
          <ul>
            <li><a href={`mailto:${EMAIL}`}><MailIcon />{EMAIL}</a></li>
            <li><a href={INSTAGRAM} target="_blank" rel="noopener"><InstagramIcon />Instagram</a></li>
          </ul>
          <p className="request__place">{t('place')}</p>
        </div>
      </div>
    </section>
  )
}
