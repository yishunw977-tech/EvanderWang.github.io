import {
  pages,
  href,
  items,
  langs,
  itemLink,
  local,
  label,
  now,
  about,
  settings,
  country,
} from '../lib/site'
import type { Lang } from '../lib/dates'
export function getStaticPaths() {
  return langs.map((lang) => ({ params: { lang } }))
}
export function GET({ params }: { params: { lang: Lang } }) {
  const lang = params.lang
  return Response.json([
    ...pages
      .filter((p) => p !== 'admin')
      .map((p) => ({
        title: label(p, lang),
        link: href(lang, p),
        type: settings.title,
        text:
          p === 'about'
            ? Object.values(about).flat().join(' ')
            : p === 'now'
              ? Object.values(now).join(' ')
              : p === 'home'
                ? local(about, 'tagline', lang)
                : p === 'contact'
                  ? [settings.github, settings.email, ...settings.links.map((link) => link.label)].join(
                      ' ',
                    )
                  : label(p, lang === 'en' ? 'zh' : 'en'),
      })),
    ...items.map((r) => ({
      title: r.title,
      type: label(r.kind, lang),
      link: itemLink(r, lang),
      text: [...Object.values(r).flat(), 'country' in r ? country(r.country, lang) : ''].join(' '),
    })),
  ])
}
