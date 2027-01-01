import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs'
import { parse, stringify } from 'yaml'
import { isDeepStrictEqual } from 'node:util'

export const sections = ['writing', 'travel', 'postcards', 'projects', 'bookshelf']
export function unpack(source, markdown = true) {
  if (!markdown) return { fields: parse(source), body: '' }
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(source)
  if (!match) throw new Error('Missing YAML front matter')
  return { fields: parse(match[1]), body: match[2] }
}
const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trimEnd()
const clean = ({ fields: { publishedAt, updatedAt, ...fields }, body }) => ({
  fields,
  body: body.trimEnd(),
})
/** Walk the mainline only. An editor saving a draft, a merge from a feature branch
 * and Actions writing timestamps are three distinct events. Stable UUID filenames
 * keep the timeline independent of the displayed slug. */
export function entry(file, cwd = process.cwd(), write = false) {
  const path = cwd + '/' + file
  const markdown = file.endsWith('.md')
  const current = unpack(readFileSync(path, 'utf8'), markdown)
  const { fields, body } = current
  let rows = []
  try {
    rows = git(cwd, 'log', '--first-parent', '--format=%H %cI', '--', file).split('\n').filter(Boolean)
  } catch (err) {
    if (process.env.GITHUB_ACTIONS || write) throw err
  }
  let publishedAt, updatedAt, last
  for (const line of rows.reverse()) {
    const [hash, time] = line.split(' ')
    let source
    try {
      source = git(cwd, 'show', hash + ':' + file)
    } catch {
      continue
    }
    let version
    try {
      version = unpack(source, markdown)
    } catch {
      continue
    }
    if (!version.fields || (markdown && version.fields.id !== fields.id)) continue
    const stamp = new Date(time).toISOString()
    if (markdown && version.fields.draft === false) publishedAt ??= stamp
    const next = clean(version)
    if (!isDeepStrictEqual(last, next)) updatedAt = stamp
    last = next
  }
  // A source ZIP may have no Git directory. Use stored values, then file mtime
  // solely for a local preview of new, uncommitted content.
  if (!last && (write || process.env.GITHUB_ACTIONS)) throw new Error('Missing Git history: ' + file)
  updatedAt ??= fields.updatedAt || statSync(path).mtime.toISOString()
  if (!last) publishedAt = fields.publishedAt
  if (markdown && fields.draft === false && !publishedAt) {
    if (write || process.env.GITHUB_ACTIONS) throw new Error('Commit before publishing: ' + file)
    publishedAt = updatedAt
  }
  const data = { ...fields, updatedAt, publishedAt }
  if (write && (updatedAt !== fields.updatedAt || publishedAt !== fields.publishedAt)) {
    const yaml = stringify(data, { lineWidth: 0 })
    writeFileSync(path, markdown ? '---\n' + yaml + '---\n' + body : yaml)
  }
  return { ...data, content: body }
}
export function files(section) {
  return readdirSync('content/' + section, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) => 'content/' + section + '/' + f.name)
}
