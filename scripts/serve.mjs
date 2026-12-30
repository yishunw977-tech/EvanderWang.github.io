import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain',
}
export function staticServer(directory = 'dist', prefix = '/') {
  const root = resolve(directory)
  return createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (!path.startsWith(prefix)) throw Error()
      const file = resolve(root, path.slice(prefix.length) + (path.endsWith('/') ? 'index.html' : ''))
      if (!file.startsWith(root + sep)) throw Error()
      const data = await readFile(file)
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
      res.end(data)
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/html' })
      res.end(await readFile(resolve(root, '404.html')).catch(() => Buffer.from('Not found')))
    }
  })
}
if (process.argv[1] === import.meta.filename)
  staticServer().listen(3000, '0.0.0.0', () => console.log('Preview listening on port 3000'))
