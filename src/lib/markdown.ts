import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkRehype from 'remark-rehype'
import sanitize from 'rehype-sanitize'
import katex from 'rehype-katex'
import slug from 'rehype-slug'
import shiki from '@shikijs/rehype'
import stringify from 'rehype-stringify'
import { visit } from 'unist-util-visit'
import { toString } from 'hast-util-to-string'
import type { Root } from 'hast'
import { asset, imageData } from './site'

export async function markdown(body: string) {
  const toc: { title: string; id: string; level: string }[] = []
  const rendered = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype)
    .use(sanitize)
    .use(slug, { prefix: 'section-' })
    .use(() => (root: Root) => {
      visit(root, 'element', (node) => {
        const p = node.properties
        if (/^h[1-4]$/.test(node.tagName))
          toc.push({ title: toString(node), id: String(p.id), level: node.tagName })
        if (node.tagName === 'a' && !p.href) node.tagName = 'span'
        if (node.tagName === 'a' && typeof p.href === 'string') {
          if (/^\/(?!\/)/.test(p.href)) p.href = asset(p.href)
          if (p.href.toString().startsWith('#') && !String(p.href).startsWith('#user-content-'))
            p.href = '#section-' + String(p.href).slice(1)
          p.rel = ['noopener', 'noreferrer']
        }
        if (node.tagName === 'img') {
          const path = String(p.src)
          if (!path.startsWith('/media/')) {
            node.tagName = 'span'
            node.children = [{ type: 'text', value: String(p.alt || '') }]
            node.properties = {}
            return
          }
          const { src, srcset, width, height } = imageData(decodeURI(path))
          node.properties = {
            alt: String(p.alt || ''),
            src,
            srcSet: srcset,
            width,
            height,
            sizes: '(max-width:800px) 90vw, 740px',
            loading: 'lazy',
          }
        }
      })
    })
    .use(katex, { trust: false, strict: 'ignore', maxExpand: 500, maxSize: 20 })
    .use(shiki, { theme: 'github-dark', lazy: true, fallbackLanguage: 'text' })
    .use(stringify)
    .process(body)
  const han = body.match(/\p{Script=Han}/gu)?.length || 0
  const words = body
    .replace(/\p{Script=Han}/gu, ' ')
    .split(/\s+/)
    .filter(Boolean).length
  return { html: String(rendered), toc, minutes: Math.max(1, Math.ceil(words / 220 + han / 400)) }
}
