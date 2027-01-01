import { mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { parse } from 'yaml'
import { entry, files, sections } from './history.mjs'
import { item, settingsSchema } from '../src/lib/schema.ts'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import { visit } from 'unist-util-visit'

const settings = settingsSchema.parse(parse(readFileSync('content/settings.yml', 'utf8')))
const about = parse(readFileSync('content/about.yml', 'utf8'))
const now = entry('content/now.yml')
const seen = new Set(),
  references = new Set(),
  media = {},
  items = []
function unique(key) {
  if (seen.has(key)) throw new Error('Duplicate ' + key)
  seen.add(key)
}
for (const kind of sections)
  for (const file of files(kind)) {
    try {
      const data = entry(file)
      if (data.draft !== false) continue
      const row = item.parse({
        ...Object.fromEntries(Object.entries(data).filter(([, v]) => v != null && v !== '')),
        kind,
      })
      unique('id ' + row.id)
      unique(kind + '/' + row.slug)
      if (row.translationKey) unique('translation ' + row.translationKey + ' ' + row.language)
      for (const url of [
        row.coverImage,
        ...row.gallery,
        row.postcardImage,
        row.stampImage,
        row.postmarkImage,
      ])
        if (url) references.add(url)
      visit(unified().use(remarkParse).parse(row.content), (node) => {
        if ((node.type === 'image' || node.type === 'definition') && node.url.startsWith('/media/'))
          references.add(decodeURI(node.url))
      })
      items.push(row)
    } catch (e) {
      throw new Error(file + ' ' + e.message)
    }
  }
items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
rmSync('public/media', { recursive: true, force: true })
mkdirSync('public/media', { recursive: true })
for (const url of references) {
  const path = realpathSync('content' + url)
  if (
    !path.startsWith(realpathSync('content/media') + '/') ||
    !/^\/media\/[\w./ -]+\.(png|jpe?g|webp|avif)$/i.test(url)
  )
    throw new Error('Invalid media path ' + url)
  const bytes = readFileSync(path)
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20)
  const sizes = new Map()
  for (const width of [480, 960, 1680]) {
    const { data, info } = await sharp(bytes, { limitInputPixels: 60000000 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true })
    const src = 'media/' + hash + '-' + info.width + '.webp'
    writeFileSync('public/' + src, data)
    sizes.set(info.width, src + ' ' + info.width + 'w')
    media[url] = { src, srcset: [...sizes.values()].join(', '), width: info.width, height: info.height }
    if (info.width < width) break
  }
}
writeFileSync('src/generated.json', JSON.stringify({ items, settings, about, now, media }, null, 2))
console.log('Public archive: %d entries, %d images', items.length, references.size)
