import raw from '../generated.json'
import type { Archive, Kind, Item } from './schema'
import { cardDate, locale, type Lang } from './dates'
export const { items, about, settings, media, now } = raw as unknown as Archive
export const labels = {
  home: ['Home', '首页'],
  about: ['About', '关于'],
  writing: ['Writing', '写作'],
  projects: ['Projects', '项目'],
  travel: ['Travel', '旅行'],
  postcards: ['Postcards', '明信片'],
  bookshelf: ['Bookshelf', '书影音'],
  now: ['Now', '近况'],
  contact: ['Contact', '联系'],
  admin: ['Administration', '管理入口'],
}
export type Page = keyof typeof labels
export const sections: Kind[] = ['writing', 'projects', 'travel', 'postcards', 'bookshelf']
export const pages = Object.keys(labels) as Page[]
export const langs: Lang[] = ['en', 'zh']
export const translate = (lang: Lang) => (en: string, zh: string) => (lang === 'zh' ? zh : en)
export const label = (page: Page, lang: Lang) => labels[page][Number(lang === 'zh')]
export const local = (data: Archive['about'], key: string, lang: Lang) =>
  data[key + (lang === 'zh' ? 'Zh' : '')] || data[key] || ''
export const base = import.meta.env.BASE_URL.replace(/\/$/, '') + '/'
export const asset = (path: string) => base + path.replace(/^\//, '')
export function href(lang: Lang, page: Page = 'home', slug?: string) {
  return asset(
    (lang === 'zh' ? 'zh/' : '') + (page === 'home' ? '' : page + '/') + (slug ? slug + '/' : ''),
  )
}
export const itemLink = (row: Item, lang: Lang) => href(lang, row.kind, row.slug)
export function paired(row: Item) {
  return row.kind === 'writing' && row.translationKey
    ? items.find(
        (r) =>
          r.kind === 'writing' && r.translationKey === row.translationKey && r.language !== row.language,
      )
    : undefined
}
export function country(code: string, lang: Lang) {
  return new Intl.DisplayNames(locale(lang), { type: 'region' }).of(code) || code
}
export const photo = (r: Item) => (r.kind === 'postcards' ? r.postcardImage : r.coverImage)
export function imageData(path: string) {
  const info = media[path]
  if (!info) throw new Error('Missing image ' + path)
  return { ...info, src: asset(info.src), srcset: info.srcset.split(', ').map(asset).join(', ') }
}
export const year = (r: Item) =>
  (r.kind === 'travel' ? r.startDate : r.kind === 'postcards' ? cardDate(r) : r.publishedAt).slice(0, 4)
export const unique = (values: string[]) => [...new Set(values.filter(Boolean))]
export function collection(kind: Page) {
  return items
    .filter((row) => row.kind === kind)
    .sort((a, b) => {
      if (a.kind === 'travel' && b.kind === 'travel') return b.startDate.localeCompare(a.startDate)
      if (a.kind === 'postcards' && b.kind === 'postcards') return cardDate(b).localeCompare(cardDate(a))
      return b.publishedAt.localeCompare(a.publishedAt)
    })
}
export function statistics(lang: Lang) {
  const t = translate(lang)
  const trips = items.filter((r) => r.kind === 'travel')
  const cards = items.filter((r) => r.kind === 'postcards')
  return [
    [unique(trips.map((r) => r.country)).length, t('Countries & territories visited', '到访国家和地区')],
    [
      unique(trips.flatMap((r) => r.cities.map((c) => r.country + '/' + c.trim().toLowerCase()))).length,
      t('Cities explored', '探索城市'),
    ],
    [collection('writing').length, t('Articles published', '已发布文章')],
    [cards.filter((c) => c.direction === 'Received').length, t('Postcards received', '收到明信片')],
    [cards.filter((c) => c.direction === 'Sent').length, t('Postcards sent', '寄出明信片')],
    [collection('projects').length, t('Projects built', '项目')],
  ] as const
}
export const copy = (lang: Lang) => ({
  writing: translate(lang)('Notes, essays, and reflections.', '笔记、随笔和思考。'),
  projects: translate(lang)('Things I build and how they work.', '我的作品与背后的原理。'),
  travel: translate(lang)('Places, journeys, and field notes.', '目的地、旅途与见闻。'),
  postcards: translate(lang)('Mail sent and received.', '收藏寄出与收到的明信片。'),
  bookshelf: translate(lang)('Books, films, and documentaries.', '书籍、电影和纪录片。'),
})
export function category(value: string, lang: Lang) {
  const translations: Record<string, string> = {
    Technology: '技术',
    'Artificial Intelligence': '人工智能',
    Society: '社会',
    Education: '教育',
    Travel: '旅行',
    Life: '生活',
    Reflections: '思考',
    Others: '其他',
    Africa: '非洲',
    Asia: '亚洲',
    Europe: '欧洲',
    'North America': '北美洲',
    'South America': '南美洲',
    Oceania: '大洋洲',
    Antarctica: '南极洲',
    Sent: '寄出',
    Received: '收到',
    Book: '书籍',
    Film: '电影',
    Documentary: '纪录片',
    Reading: '在读',
    Completed: '已完成',
    'Want to Read': '想读',
    en: '英文',
    zh: '中文',
  }
  return lang === 'zh'
    ? translations[value] || value
    : ({ en: 'English', zh: '中文' } as Record<string, string>)[value] || value
}
