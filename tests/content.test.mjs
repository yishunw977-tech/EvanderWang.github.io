import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { parse } from 'yaml'
import { date, period, days, duration, validatePeriod, anniversary } from '../src/lib/dates.ts'
import { item, settingsSchema } from '../src/lib/schema.ts'
import { entry, sections } from '../scripts/history.mjs'
import { deployment } from '../scripts/site.mjs'

test('Singapore dates and inclusive duration are independent of publication', () => {
  const row = {
    startDate: '2026-07-12',
    endDate: '2026-07-16',
    datePrecision: 'day',
    publishedAt: '2026-12-30',
  }
  assert.equal(period(row, 'en'), 'July 12–16, 2026')
  assert.equal(days(duration(row.startDate, row.endDate, true), 'en'), '5 Days')
  assert.equal(date(row.publishedAt, 'en'), 'December 30, 2026')
  assert.equal(duration(row.startDate, row.startDate, true), 1)
  assert.equal(duration(row.startDate, row.endDate), 4)
  assert.equal(duration(row.startDate, undefined, true), undefined)
  assert.equal(duration('2024-02-28', '2024-03-01', true), 3)
})
test('Historical years, months, leap dates and anniversaries', () => {
  for (const [value, precision, display] of [
    ['2016', 'year', '2016'],
    ['2016-05', 'month', 'May 2016'],
  ]) {
    validatePeriod(value, undefined, precision)
    assert.equal(
      period({ startDate: value, datePrecision: precision, publishedAt: '2030-01-01' }, 'en'),
      display,
    )
    assert.equal(duration(value, value, true), undefined)
    assert.equal(anniversary(value, '2027-01-01'), false)
  }
  assert(anniversary('2016-07-12', '2027-07-12'))
  assert(!anniversary('2027-07-12', '2027-07-12'))
  assert.throws(() => validatePeriod('2023-02-29', undefined, 'day'))
  assert.throws(() => validatePeriod('2020-02', '2020-01', 'month'))
  assert.throws(() => validatePeriod('2020', '2020-02', 'year'))
})
test('History handles draft to publication, automatic writes, edits and republishing', (t) => {
  mkdirSync('test-results', { recursive: true })
  const cwd = mkdtempSync('test-results/history-')
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  function commit(day, source) {
    if (source) writeFileSync(cwd + '/one.md', source)
    git('add', 'one.md')
    const stamp = day + 'T10:20:00Z'
    execFileSync('git', ['commit', '-q', '-m', 'Fixture'], {
      cwd,
      env: { ...process.env, GIT_AUTHOR_DATE: stamp, GIT_COMMITTER_DATE: stamp },
    })
  }
  const initial = '---\nid: one\nslug: first\ndraft: true\n---\n# Article\n'
  commit('2026-01-01', initial)
  assert.equal(entry('one.md', cwd, true).publishedAt, undefined)
  commit('2026-01-02')
  commit('2026-12-30', initial.replace('true', 'false'))
  const first = entry('one.md', cwd, true)
  assert.equal(first.publishedAt, '2026-12-30T10:20:00.000Z')
  commit('2026-12-31')
  assert.equal(entry('one.md', cwd, true).updatedAt, first.updatedAt)
  assert.equal(git('status', '--short'), '')
  commit('2027-01-01', initial.replace('true', 'false').replace('first', 'changed') + 'edited')
  const edited = entry('one.md', cwd, true)
  assert.equal(edited.publishedAt, first.publishedAt)
  assert.equal(edited.updatedAt, '2027-01-01T10:20:00.000Z')
  commit('2027-03-02', initial)
  commit('2027-04-02', initial.replace('true', 'false'))
  assert.equal(entry('one.md', cwd).publishedAt, first.publishedAt)
})
test('Pages CMS field contract, repository destinations and workflow', () => {
  const cfg = parse(readFileSync('.pages.yml', 'utf8'))
  assert.equal(cfg.content.length, 8)
  assert(existsSync(cfg.media.input))
  assert.equal(cfg.media.output, '/media')
  const groups = cfg.content.filter((s) => s.type === 'collection')
  assert.deepEqual(groups.map((g) => g.path.split('/')[1]).sort(), [...sections].sort())
  for (const schema of cfg.content) {
    assert(existsSync(schema.path))
    const fields = new Map(schema.fields.map((f) => [f.name, { ...cfg.components[f.component], ...f }]))
    for (const f of fields.values()) {
      assert(f.type)
      if (f.pattern) new RegExp(f.pattern.regex)
    }
    if (schema.type === 'collection') {
      assert.equal(schema.view.default.sort, 'updatedAt')
      assert.equal(fields.get('draft').default, true)
      assert.equal(fields.get('publishedAt').readonly, true)
      assert.equal(fields.get('updatedAt').readonly, true)
      assert.equal(fields.get('id').type, 'uuid')
      assert.equal(schema.filename, '{id}.md')
      if (schema.name === 'travel')
        for (const field of [
          'startDate',
          'endDate',
          'datePrecision',
          'country',
          'cities',
          'body',
          'gallery',
          'placesVisited',
          'region',
          'transportation',
          'description',
          'tags',
          'featured',
        ])
          assert(fields.has(field))
    }
  }
  const workflow = parse(readFileSync('.github/workflows/pages.yml', 'utf8'))
  assert.equal(workflow.jobs.build.steps[0].with['fetch-depth'], 0)
  assert.equal(workflow.permissions.contents, 'read')
  assert(workflow.jobs.timestamps.if.includes('refs/heads/main'))
})
test('Dangerous URLs and slugs are rejected', () => {
  assert(!settingsSchema.safeParse({ title: 'Test', github: 'javascript:alert(1)' }).success)
  assert(
    !item.safeParse({
      kind: 'projects',
      title: 'Example',
      slug: '../admin',
      id: 'x',
      draft: false,
      publishedAt: 't',
      updatedAt: 't',
    }).success,
  )
})
test('Root, project and custom-domain routing', () => {
  assert.equal(deployment({}).base, '/')
  assert.equal(deployment({ GITHUB_REPOSITORY: 'EW/ew.github.io' }).base, '/')
  assert.equal(
    deployment({ GITHUB_REPOSITORY: 'yishunw977-tech/EvanderWang.github.io' }).base,
    '/EvanderWang.github.io',
  )
  assert.equal(deployment({ GITHUB_REPOSITORY: 'EW/notes', SITE_URL: 'https://example.org' }).base, '/')
})
