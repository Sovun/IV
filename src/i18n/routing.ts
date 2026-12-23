import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['ua', 'en'],
  defaultLocale: 'ua',
  // The bare address always opens in Ukrainian. Detection cannot do it: browsers ask for "uk", which is not "ua",
  // so a Ukrainian browser with English second was sent to /en.
  localeDetection: false,
  // The middleware's own Link header would tag Ukrainian as "ua" (not a valid
  // language code); the pages declare correct hreflang tags in <head> instead.
  alternateLinks: false
})
