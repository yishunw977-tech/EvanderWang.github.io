import { cpSync, mkdirSync, mkdtempSync, writeFileSync, symlinkSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { stringify } from 'yaml'
export const project = 'EvanderWang.github.io'
export async function fixture() {
  mkdirSync('test-results', { recursive: true })
  const cwd = mkdtempSync(resolve('test-results', 'example-'))
  for (const path of [
    'src',
    'scripts',
    'public',
    'astro.config.mjs',
    'tsconfig.json',
    'package.json',
    'content/about.yml',
    'content/settings.yml',
    'content/now.yml',
  ])
    cpSync(path, cwd + '/' + path, { recursive: true })
  for (const dir of ['media', 'writing', 'projects', 'travel', 'postcards', 'bookshelf'])
    mkdirSync(cwd + '/content/' + dir, { recursive: true })
  symlinkSync(resolve('node_modules'), cwd + '/node_modules', 'junction')
  const git = (...args) => execFileSync('git', args, { cwd })
  git('init', '-q')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  const run = (cmd, args) =>
    execFileSync(cmd, args, {
      cwd,
      stdio: 'inherit',
      env: {
        ...process.env,
        GITHUB_REPOSITORY: 'yishunw977-tech/' + project,
        BASE_PATH: '/' + project,
        SITE_URL: '',
      },
    })
  const save = (kind, slug, fields, body = '') => {
    const metadata = { id: slug, title: slug, slug, draft: false, language: 'en', ...fields }
    writeFileSync(
      cwd + '/content/' + kind + '/' + slug + '.md',
      '---\n' + stringify(metadata) + '---\n' + body,
    )
  }
  function commit(day) {
    git('add', 'content')
    const stamp = day + 'T12:00:00Z'
    execFileSync('git', ['commit', '-q', '-m', 'Fixture'], {
      cwd,
      env: { ...process.env, GIT_AUTHOR_DATE: stamp, GIT_COMMITTER_DATE: stamp },
    })
  }
  await sharp('public/art/alps-1536.webp')
    .withExif({ IFD0: { Artist: 'REMOVE-ME' } })
    .jpeg()
    .toFile(cwd + '/content/media/photo.jpg')
  await sharp('public/art/writing.webp')
    .png()
    .toFile(cwd + '/content/media/draft.png')
  const photo = '/media/photo.jpg'
  const article = {
    category: 'Technology',
    author: 'Fixture',
    summary: 'Test entry',
    tags: ['testing'],
    translationKey: 'one',
  }
  const body = [
    '## Sample heading',
    'An isolated browser fixture. $x^2$',
    '> Quoted text',
    '| A | B |\n|---|---|\n| one | two |',
    '~~~js\nconst value = 1;\n~~~',
    '![Scene](/media/photo.jpg)',
    '[unsafe](javascript:alert(1))',
    '<script>window.INJECTED=true</script>',
    '[Local link](/travel/)',
  ].join('\n\n')
  save('writing', 'unlisted', { draft: true, title: 'DRAFT-FIXTURE', coverImage: '/media/draft.png' })
  save('writing', 'no-flag', { draft: undefined, title: 'DRAFT-FIXTURE' })
  save('writing', 'sample-en', { ...article, title: 'Test English' }, body)
  save('travel', 'singapore', {
    title: 'Singapore',
    country: 'SG',
    continent: 'Asia',
    cities: ['Singapore'],
    startDate: '2026-07-12',
    endDate: '2026-07-16',
    datePrecision: 'day',
  })
  save('projects', 'project-test', {
    summary: 'Overview',
    stack: ['Astro'],
    featured: true,
    gallery: [photo],
    github: 'https://github.com/',
    demo: 'https://example.org/',
  })
  save('bookshelf', 'shelf-test', { medium: 'Film', status: 'Completed', rating: 4 })
  save('postcards', 'card-test', {
    country: 'GB',
    otherCountry: 'FR',
    postcardImage: photo,
    stampImage: photo,
    direction: 'Received',
    sentDate: '2022-07-12',
    receivedDate: '2022-07-16',
  })
  commit('2026-12-30')
  save('writing', 'sample-zh', { ...article, language: 'zh', title: '中文测试' }, '## 正文\n\n测试。')
  save(
    'writing',
    'newer',
    { ...article, translationKey: undefined, title: 'Another post' },
    'No translation.',
  )
  save('travel', 'year-only', {
    title: 'Thailand',
    country: 'TH',
    continent: 'Asia',
    startDate: '2016',
    datePrecision: 'year',
  })
  save('travel', 'month-only', {
    title: 'Month only',
    country: 'TH',
    continent: 'Asia',
    startDate: '2020-03',
    datePrecision: 'month',
  })
  commit('2030-01-10')
  run('node', ['scripts/stamp.mjs'])
  commit('2030-01-11')
  save('writing', 'sample-en', { ...article, title: 'Edited English' }, body + '\n\nUpdated.')
  commit('2031-02-21')
  run('npm', ['run', 'build'])
  return cwd
}
if (process.argv[1] === import.meta.filename) console.log(await fixture())
