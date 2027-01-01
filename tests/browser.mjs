import { chromium } from 'playwright'
import { readFileSync, existsSync, readdirSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import sharp from 'sharp'
import { staticServer } from '../scripts/serve.mjs'
import { fixture, project } from './fixture.mjs'
const out = 'test-results/screens'
mkdirSync(out, { recursive: true })
const widths = [375, 430, 768, 1024, 1440, 1920]
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
const failures = []
async function check(folder, prefix, examples) {
  const server = staticServer(folder, prefix)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + prefix
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light' })
  page.setDefaultTimeout(8000)
  page.on('pageerror', (error) => failures.push(String(error) + ' ' + page.url()))
  page.on('response', (r) => {
    if (r.status() >= 400) failures.push(r.url())
  })
  const go = async (path = '') => {
    const response = await page.goto(url + path)
    assert.equal(response.status(), 200, path)
    await page.evaluate(() => document.fonts.ready)
  }
  const fit = async (tag) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert(overflow <= 1, tag + ' horizontal overflow ' + overflow)
  }
  const snap = async (name) =>
    page.screenshot({ path: out + '/' + name + '.png', fullPage: true, animations: 'disabled' })
  try {
    const files = readdirSync(folder, { recursive: true }).filter((f) => /\.(html|xml|json)$/.test(f))
    const routes = []
    for (const file of files) {
      const src = readFileSync(resolve(folder, file), 'utf8')
      assert(!src.includes('DRAFT-FIXTURE') && !src.includes('unlisted/'), file)
      if (!file.endsWith('.html')) continue
      routes.push(file.replace(/index\.html$/, ''))
      for (const [, link] of src.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        assert(link.startsWith(prefix), file + ' wrong prefix ' + link)
        const local = link.slice(prefix.length).split(/[?#]/)[0]
        assert(
          existsSync(resolve(folder, local + (!local || local.endsWith('/') ? 'index.html' : ''))),
          file + ' missing ' + link,
        )
      }
    }
    console.log('Checked local links and draft isolation on', routes.length, 'HTML pages under', prefix)
    for (const width of process.env.QUICK ? [1440] : examples ? [375, 1440] : widths) {
      await page.setViewportSize({ width, height: width < 768 ? 880 : 1000 })
      for (const route of routes) {
        await go(route)
        await fit(width + route)
        assert.equal(await page.locator('h1').count(), 1, route)
        if (!examples && ['', 'zh/', '404.html', 'travel/'].includes(route))
          await snap((route.replaceAll('/', '-') || 'home-') + width)
        if (
          examples &&
          ['writing/sample-en/', 'travel/', 'postcards/', 'travel/singapore/'].includes(route)
        )
          await snap('data-' + route.replaceAll('/', '-') + width)
      }
      console.log('Layout passed', width)
    }
    await go()
    await page.locator('.extra summary').click()
    await page.locator('.extra a').first().click()
    assert(page.url().endsWith('bookshelf/'))
    await go()
    await page.keyboard.press('Control+k')
    await page.locator('.search input').fill(examples ? 'Edited English' : 'Travel')
    await page.waitForSelector('#results a')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/' + (examples ? 'writing/sample-en/' : 'travel/'))
    await go()
    await page.click('#theme')
    await page.reload()
    assert.equal(
      await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      'rgb(16, 17, 20)',
    )
    await snap((examples ? 'data-' : '') + 'dark')
    await page.click('#language')
    await page.waitForURL('**/zh/')
    await page.goto(url)
    await page.waitForURL('**/zh/')
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
    await page.click('#language')
    await page.waitForURL(url)
    await page.click('#theme')
    await page.setViewportSize({ width: 375, height: 850 })
    await page.locator('.mobile summary').click()
    await page.locator('.mobile a').nth(4).click()
    await page.waitForURL('**/travel/')
    assert(await page.isHidden('#map-panel'))
    await page.click('#show-map')
    await page.waitForSelector('.land', { state: 'attached' })
    assert((await page.locator('.land').count()) > 200)
    await page.click('#globe')
    await page.waitForTimeout(180)
    const d = await page.locator('.water').getAttribute('d')
    await page.click('#zoom-in')
    await page.waitForFunction((s) => document.querySelector('.water').getAttribute('d') !== s, d)
    await page.click('#zoom-reset')
    await page.click('#flat')
    await page.waitForTimeout(200)
    await page.locator('.land').first().dispatchEvent('click')
    assert(await page.inputValue('[data-key=country]'))
    await page.click('#clear')
    await page.click('#show-list')
    assert(await page.isHidden('#map-panel'))
    const touch = await browser.newPage({
      viewport: { width: 390, height: 840 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
      colorScheme: 'dark',
    })
    await touch.goto(url + 'travel/')
    assert.equal(
      await touch.evaluate(() => getComputedStyle(document.body).backgroundColor),
      'rgb(16, 17, 20)',
    )
    await touch.tap('#show-map')
    await touch.waitForSelector('.water')
    const water = await touch.locator('.water').getAttribute('d')
    await touch.tap('#zoom-in')
    await touch.waitForFunction((d) => document.querySelector('.water').getAttribute('d') !== d, water)
    await touch.tap('#show-list')
    await touch.close()
    if (examples) {
      await page.clock.setFixedTime(new Date('2032-07-12T12:00:00Z'))
      await page.reload()
      assert((await page.locator('#memory').innerText()).includes('Singapore'))
      await page.click('#show-map')
      await page.waitForSelector('.pin')
      assert.equal(await page.locator('.pin').count(), 2)
      await page.click('#show-list')
      assert.equal(await page.locator('.visited').count(), 2)
      assert.equal(await page.locator('#entries h3').first().innerText(), 'Singapore')
      await page.selectOption('#sort', 'oldest')
      assert.equal(await page.locator('#entries h3').first().innerText(), 'Thailand')
      await page.selectOption('#sort', 'published')
      assert.notEqual(await page.locator('#entries h3').first().innerText(), 'Singapore')
      await page.selectOption('[data-key=year]', '2016')
      assert.equal(await page.locator('.entry:visible').count(), 1)
      await go('travel/singapore/')
      const info = await page.locator('.reader').innerText()
      for (const word of ['July 12–16, 2026', '5 Days', 'Published on December 30, 2026'])
        assert(info.includes(word), info)
      await go('travel/year-only/')
      const date = await page.locator('.reader .lead').first().innerText()
      assert.equal(date, '2016')
      await go('writing/')
      await page.selectOption('[data-key=language]', 'zh')
      assert.equal(await page.locator('.entry:visible').count(), 1)
      await go('writing/sample-en/')
      await page.reload()
      assert(!(await page.evaluate(() => window.INJECTED)))
      for (const sel of [
        '.shiki',
        '.katex',
        '.article-toc a',
        '.prose table',
        '.prose blockquote',
        '.prose img[srcset]',
      ])
        assert(await page.locator(sel).count(), sel)
      assert.equal(await page.locator('a[href^="javascript:"]').count(), 0)
      assert((await page.locator('.metadata').innerText()).includes('December 30, 2026'))
      await page.click('.article-toc a')
      assert(page.url().endsWith('#section-sample-heading'))
      await page.click('#language')
      await page.waitForURL('**/zh/writing/sample-zh/')
      await go('postcards/')
      await page.click('#show-map')
      await page.waitForSelector('.route')
      await page.click('.print')
      assert(await page.isVisible('dialog.viewer'))
      await page.keyboard.press('Escape')
      await page.locator('.entry a').click()
      assert((await page.locator('.facts').innerText()).includes('4 Days'))
      const images = readdirSync(resolve(folder, 'media'))
      assert.equal(images.length, 3)
      for (const image of images) {
        const meta = await sharp(resolve(folder, 'media', image)).metadata()
        assert(!meta.exif)
      }
    }
    assert.deepEqual(failures, [])
    console.log('Search, navigation, language, theme, maps and interaction checks passed.')
  } finally {
    await page.close()
    server.close()
  }
}
try {
  await check('dist', '/', false)
  const root = process.env.TEST_FIXTURE || (await fixture())
  await check(root + '/dist', '/' + project + '/', true)
  if (!process.env.TEST_FIXTURE) rmSync(root, { recursive: true, force: true })
} finally {
  await browser.close()
}
