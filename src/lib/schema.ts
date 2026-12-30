import { z } from 'zod'
import { validatePeriod } from './dates.ts'
const text = z.string().trim().min(1)
const optional = z.string().optional()
const link = z.url({ protocol: /^https$/ }).optional()
const list = z.array(text).default([])
const iso = z.string().regex(/^[A-Z]{2}$/)
const image = z.string().regex(/^\/media\/[\w./ -]+\.(png|jpe?g|webp|avif)$/i)
const calendar = z.coerce.string()
const common = z.object({
  id: text,
  title: text,
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  language: z.enum(['en', 'zh']).default('en'),
  publishedAt: text,
  updatedAt: text,
  draft: z.literal(false),
  featured: z.boolean().default(false),
  tags: list,
  content: z.string().default(''),
  coverImage: image.optional(),
  gallery: z.array(image).default([]),
  author: optional,
  summary: optional,
  description: optional,
  subtitle: optional,
})
const categories = [
  'Technology',
  'Artificial Intelligence',
  'Society',
  'Education',
  'Travel',
  'Life',
  'Reflections',
  'Others',
] as const
const writing = common.extend({
  kind: z.literal('writing'),
  category: z.enum(categories),
  translationKey: optional,
  summary: text,
  author: text,
})
const travel = common.extend({
  kind: z.literal('travel'),
  country: iso,
  region: optional,
  cities: list,
  continent: text,
  startDate: calendar,
  endDate: calendar.optional(),
  datePrecision: z.enum(['year', 'month', 'day']),
  placesVisited: list,
  transportation: list,
})
const postcards = common.extend({
  kind: z.literal('postcards'),
  direction: z.enum(['Sent', 'Received']),
  country: iso,
  otherCountry: iso.optional(),
  city: optional,
  sentDate: optional,
  receivedDate: optional,
  postcardImage: image,
  stampImage: image.optional(),
  postmarkImage: image.optional(),
  distance: z.coerce.number().nonnegative().optional(),
  collection: optional,
})
const projects = common.extend({
  kind: z.literal('projects'),
  stack: list,
  motivation: optional,
  challenges: optional,
  lessons: optional,
  github: link,
  demo: link,
})
const bookshelf = common.extend({
  kind: z.literal('bookshelf'),
  medium: z.enum(['Book', 'Film', 'Documentary']),
  status: z.enum(['Reading', 'Completed', 'Want to Read']),
  rating: z.coerce.number().int().min(1).max(5).optional(),
})
export const item = z
  .discriminatedUnion('kind', [writing, travel, postcards, projects, bookshelf])
  .transform((row) => {
    if (row.kind === 'travel') validatePeriod(row.startDate, row.endDate, row.datePrecision)
    if (row.kind === 'postcards' && (row.sentDate || row.receivedDate))
      validatePeriod((row.sentDate || row.receivedDate)!, row.receivedDate, 'day')
    return row
  })
export type Item = z.infer<typeof item>
export type Kind = Item['kind']
export type Media = Record<string, { src: string; srcset: string; width: number; height: number }>
const optionalSetting = (v: unknown) => (v === '' || v === null ? undefined : v)
export const settingsSchema = z.object({
  title: text,
  email: z.preprocess(optionalSetting, z.email().optional()),
  github: z.preprocess(optionalSetting, link),
  links: z.array(z.object({ label: text, url: link.unwrap() })).default([]),
})
export type Archive = {
  settings: z.infer<typeof settingsSchema>
  about: Record<string, string | string[]>
  now: Record<string, string>
  items: Item[]
  media: Media
}
