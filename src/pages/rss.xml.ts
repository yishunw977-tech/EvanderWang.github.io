import rss from '@astrojs/rss'
import { collection, settings, itemLink, base } from '../lib/site'
import type { APIContext } from 'astro'
export function GET({ site }: APIContext) {
  return rss({
    title: settings.title,
    description: 'Writing · ' + settings.title,
    site: new URL(base, site),
    items: collection('writing').map((r) => ({
      title: r.title,
      description: r.summary,
      pubDate: new Date(r.publishedAt),
      link: new URL(itemLink(r, r.language), site).href,
      categories: r.tags,
    })),
  })
}
