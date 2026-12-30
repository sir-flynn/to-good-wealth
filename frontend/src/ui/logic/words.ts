export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** What income is counted by. The Good Life has no months, only paydays. */
export const periodOf = ({ ring }: { ring: 'inner' | 'outer' }) => (ring === 'outer' ? 'payday' : 'month')

export const withArticle = (noun: string) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`

/** "a barista", "an electrician", "a GP" */
export const aJob = (title: string) => withArticle(title === title.toUpperCase() ? title : title.charAt(0).toLowerCase() + title.slice(1))

/** "Bea", "Bea and Marlow", "Bea, Marlow and Ada" */
export function listOf(items: string[]): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
