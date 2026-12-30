export type Lang = 'en' | 'zh'
export type JourneyDates = { startDate: string; endDate?: string; datePrecision: string }
export const locale = (lang: Lang) => (lang === 'zh' ? 'zh-CN' : 'en-US')
const format = (lang: Lang, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(lang), { timeZone: 'UTC', ...options })
const day = (s: string) => new Date(s.slice(0, 10) + 'T00:00:00Z')
export function validatePeriod(start: string, end: string | undefined, precision: string) {
  for (const s of [start, ...(end ? [end] : [])]) {
    const pattern =
      precision === 'year'
        ? /^\d{4}$/
        : precision === 'month'
          ? /^\d{4}-(0[1-9]|1[0-2])$/
          : /^\d{4}-\d{2}-\d{2}$/
    if (
      !pattern.test(s) ||
      (precision === 'day' && (Number.isNaN(+day(s)) || day(s).toISOString().slice(0, 10) !== s))
    )
      throw new Error('Check date and precision: ' + s)
  }
  if (end && end < start) throw new Error('End before start: ' + start)
}
export function date(s: string, lang: Lang) {
  if (s.length === 4) return s + (lang === 'zh' ? '年' : '')
  return format(lang, {
    year: 'numeric',
    month: 'long',
    day: s.length === 7 ? undefined : 'numeric',
  }).format(day(s.length === 7 ? s + '-01' : s))
}
export function duration(start?: string, end?: string, inclusive = false) {
  if (start?.length !== 10 || end?.length !== 10) return
  return (+day(end) - +day(start)) / 86400000 + Number(inclusive)
}
export function days(value: number | undefined, lang: Lang) {
  if (value === undefined) return ''
  return lang === 'zh' ? value + ' 天' : value + (value === 1 ? ' Day' : ' Days')
}
export function period({ startDate: s, endDate: e, datePrecision: p }: JourneyDates, lang: Lang) {
  if (!e || s === e) return date(s, lang)
  if (p !== 'day') return [s, e].map((d) => date(d, lang)).join(' – ')
  if (lang === 'zh') return date(s, lang) + '至' + date(e, lang)
  return format(lang, { month: 'long', year: 'numeric', day: 'numeric' })
    .formatRange(day(s), day(e))
    .replace(/\s*–\s*/g, '–')
}
export function anniversary(start: string, today: string) {
  return start.length === 10 && start.slice(0, 4) < today.slice(0, 4) && start.slice(5) === today.slice(5)
}
export const cardDate = (item: { direction?: string; receivedDate?: string; sentDate?: string }) =>
  (item.direction === 'Sent' ? item.sentDate : item.receivedDate) ||
  item.sentDate ||
  item.receivedDate ||
  ''
