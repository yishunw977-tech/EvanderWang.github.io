const doc = document.documentElement
const theme = document.querySelector('#theme')!
const store = (k: string, v: string) => {
  try {
    localStorage.setItem('ew-' + k, v)
  } catch {}
}
theme.addEventListener('click', () => {
  const dark = doc.dataset.theme
    ? doc.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme:dark)').matches
  doc.dataset.theme = dark ? 'light' : 'dark'
  store('theme', doc.dataset.theme)
})
document
  .querySelector('#language')!
  .addEventListener('click', () => store('lang', doc.dataset.lang === 'zh' ? 'en' : 'zh'))
const search = document.querySelector<HTMLDialogElement>('.search')!
const input = search.querySelector('input')!
const results = document.getElementById('results')!
let index: { title: string; text: string; link: string; type: string }[] = []
function render() {
  const terms = input.value.trim().toLowerCase().split(/\s+/)
  const hits = index.filter((r) =>
    terms.every((term) => (r.title + ' ' + r.text + ' ' + r.type).toLowerCase().includes(term)),
  )
  const query = terms.join(' ')
  const priority = (title: string) => {
    const normalized = title.toLowerCase()
    if (normalized === query) return 0
    if (normalized.startsWith(query)) return 1
    return normalized.includes(query) ? 2 : 3
  }
  hits.sort((a, b) => priority(a.title) - priority(b.title))
  results.replaceChildren(
    ...hits.map((r) => {
      const a = document.createElement('a')
      a.href = r.link
      a.textContent = r.title
      const span = document.createElement('span')
      span.textContent = r.type
      a.append(span)
      return a
    }),
  )
  if (!hits.length) results.textContent = search.dataset.empty!
}
function closeMenus() {
  document.querySelectorAll('header details').forEach((el) => el.removeAttribute('open'))
}
async function showSearch() {
  closeMenus()
  if (!search.open) search.showModal()
  input.focus()
  if (!index.length) {
    try {
      const response = await fetch(doc.dataset.base + 'search-' + doc.dataset.lang + '.json')
      if (!response.ok) throw Error()
      index = await response.json()
    } catch {
      results.textContent = search.dataset.failed!
      return
    }
  }
  render()
}
document.querySelector('#search-toggle')!.addEventListener('click', showSearch)
document.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest('header details')) closeMenus()
})
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    showSearch()
  }
  if (e.key === 'Escape') closeMenus()
})
input.addEventListener('input', render)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    results.querySelector('a')?.click()
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    results.querySelector('a')?.focus()
  }
})
search.addEventListener('click', (e) => {
  if (e.target === search) search.close()
})
const previews = document.querySelectorAll<HTMLButtonElement>('[data-preview]')
if (previews.length) {
  const preview = document.createElement('dialog')
  preview.className = 'viewer'
  const close = document.createElement('button')
  close.textContent = '×'
  close.setAttribute('aria-label', doc.dataset.lang === 'zh' ? '关闭' : 'Close')
  preview.append(close)
  document.body.append(preview)
  preview.onclick = () => preview.close()
  for (const button of previews)
    button.onclick = () => {
      const img = button.querySelector('img')!.cloneNode() as HTMLImageElement
      img.sizes = '94vw'
      img.loading = 'eager'
      preview.replaceChildren(close, img)
      preview.showModal()
    }
}
