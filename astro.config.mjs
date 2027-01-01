import { defineConfig } from 'astro/config'
import tailwind from '@tailwindcss/vite'
import sitemap from '@astrojs/sitemap'
import { deployment } from './scripts/site.mjs'
import { execFile } from 'node:child_process'
const { site, base } = deployment(process.env)
export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (url) => !url.endsWith('/admin/') && !url.includes('/404') })],
  vite: {
    plugins: [
      tailwind(),
      {
        name: 'archive-content',
        configureServer(server) {
          let timer
          server.watcher.on('all', (_, file) => {
            if (!file.startsWith(process.cwd() + '/content/')) return
            clearTimeout(timer)
            timer = setTimeout(
              () =>
                execFile(process.execPath, ['scripts/prepare.mjs'], (err) => {
                  if (err) server.config.logger.error(err.message)
                  else server.ws.send({ type: 'full-reload' })
                }),
              250,
            )
          })
        },
      },
    ],
  },
})
