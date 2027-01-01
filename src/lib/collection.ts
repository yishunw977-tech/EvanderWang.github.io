import { anniversary } from './dates'
import type { initMap } from './map'
const zh = document.documentElement.lang === 'zh-CN'
const kind = document.querySelector<HTMLElement>('.collection')!.dataset.kind
const list = document.getElementById('entries')!
const rows = Array.from(list.querySelectorAll<HTMLElement>('.entry')).map((el) => ({
  el,
  fields: JSON.parse(el.dataset.fields!) as Record<string, string | string[]>,
}))
const selects = Array.from(document.querySelectorAll<HTMLSelectElement>('select[data-key]'))
const countries = selects.find((s) => s.dataset.key === 'country')
const sort = document.querySelector<HTMLSelectElement>('#sort')
const reset = document.getElementById('clear')
const count = document.getElementById('count')
const panel = document.getElementById('map-panel')
let paint: Awaited<ReturnType<typeof initMap>> | undefined
function render() {
  const filters = selects.filter((s) => s.value)
  if (reset) reset.hidden = filters.length === 0
  const codes = new Set<string>(),
    routes = new Set<string>()
  let matches = 0,
    received = 0
  for (const { el, fields } of rows) {
    const passes = filters.every((s) => {
      const v = fields[s.dataset.key!]
      return s === countries || (Array.isArray(v) ? v.includes(s.value) : s.value === v)
    })
    if (passes && fields.country && kind === 'travel') codes.add(String(fields.country))
    el.hidden = !passes || !!(countries?.value && countries.value !== fields.country)
    if (el.hidden) continue
    matches++
    if (kind === 'postcards') codes.add(String(fields.country))
    if (fields.direction === 'Received') received++
    if (el.dataset.route) {
      routes.add(el.dataset.route)
      for (const code of el.dataset.route.split('-')) codes.add(code)
    }
  }
  const locations = countries?.value ? Number(matches > 0) : codes.size
  if (count) {
    if (kind === 'travel')
      count.textContent = zh
        ? matches + ' 段旅程 · ' + locations + ' 个国家和地区'
        : (matches === 1 ? '1 journey' : matches + ' journeys') +
          ' · ' +
          locations +
          ' ' +
          (locations === 1 ? 'country or territory' : 'countries & territories')
    else
      count.textContent = zh
        ? matches + ' 张明信片 · 收到 ' + received + ' · 寄出 ' + (matches - received)
        : matches +
          (matches === 1 ? ' postcard · ' : ' postcards · ') +
          received +
          ' received · ' +
          (matches - received) +
          ' sent'
  }
  document.querySelector<HTMLElement>('.empty')!.hidden = matches !== 0
  if (sort) {
    const key = ['recent', 'oldest'].includes(sort.value) ? 'start' : sort.value
    const dir = sort.value === 'oldest' ? 1 : -1
    rows.sort((a, b) => dir * a.el.dataset[key]!.localeCompare(b.el.dataset[key]!))
    list.append(...rows.map((r) => r.el))
  }
  if (!panel?.hidden) paint?.(codes, countries?.value || '', routes)
}
for (const s of selects) s.onchange = render
if (sort) sort.onchange = render
if (reset)
  reset.onclick = () => {
    for (const s of selects) s.value = ''
    render()
  }
if (panel && countries) {
  const show = document.getElementById('show-map')!
  const hide = document.getElementById('show-list')!
  function toggle(active: boolean) {
    panel!.hidden = !active
    show.setAttribute('aria-pressed', String(active))
    hide.setAttribute('aria-pressed', String(!active))
  }
  show.onclick = async () => {
    show.setAttribute('disabled', '')
    try {
      const { initMap } = await import('./map')
      paint ??= await initMap((code, name) => {
        if (!Array.from(countries.options).some((opt) => opt.value === code))
          countries.add(new Option(name, code))
        countries.value = countries.value === code ? '' : code
        render()
      })
      toggle(true)
      render()
    } catch {
      toggle(false)
      show.textContent = zh ? '重试地图' : 'Retry map'
    } finally {
      show.removeAttribute('disabled')
    }
  }
  hide.onclick = () => toggle(false)
  if (kind === 'travel' && matchMedia('(min-width: 761px)').matches && navigator.hardwareConcurrency > 2)
    show.click()
}
render()
const today = new Date()
const localDate = new Date(+today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
document.querySelectorAll<HTMLElement>('[data-anniversary]').forEach((a) => {
  if (anniversary(a.dataset.anniversary!, localDate)) {
    a.hidden = false
    document.getElementById('memory')!.hidden = false
  }
})
