import { files, sections, entry } from './history.mjs'
for (const file of ['content/now.yml', ...sections.flatMap(files)]) entry(file, process.cwd(), true)
