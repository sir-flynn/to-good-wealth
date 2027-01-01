import { money } from '../../net/money'
import type { Ending, GameState, Holding, Listing, Player } from '../../net/protocol'
import { priceMove, stakeIn } from '../logic/investing'

/** What the folder is open at. The name stays when what it names has gone, so that nobody is moved to something else under their hand. */
export interface Page { kind: 'company' | 'card' | 'ended'; id: string; name: string }

export const companyPage = ({ id, name }: Listing): Page => ({ kind: 'company', id, name })
export const cardPage = ({ id, name }: Holding): Page => ({ kind: 'card', id, name })
export const endedPage = ({ id, name }: Ending): Page => ({ kind: 'ended', id, name })

/** Whether a company has said something since the folder was last open. `read` is the key of what had been read by then: see reportsKey. */
export const isNew = (read: string, { id, reports }: Listing) => !read.split(',').includes(`${id}:${reports.length}`)

/** Where the folder opens: at news of a company that is theirs, or any news, or what is theirs, or the first. */
export function firstPage({ companies = [] }: GameState, me: Player, read: string): Page | null {
  const held = companies.filter(({ id }) => stakeIn(me, id))
  const first = held.find((company) => isNew(read, company)) ?? companies.find((company) => isNew(read, company)) ?? held[0] ?? companies[0]
  return first ? companyPage(first) : null
}

/** What stands there now. A company whose story has ended gives its page to how it ended, and not to the next company. */
export function pageNow({ companies = [], endings = [] }: GameState, page: Page | null): { company?: Listing; ending?: Ending; card?: Page } {
  if (page?.kind === 'card') return { card: page }
  const company = companies.find(({ id }) => id === page?.id)
  if (company) return { company }
  const ending = endings.find(({ id }) => id === page?.id) ?? endings.findLast(({ name }) => name === page?.name)
  return ending ? { ending } : { company: companies[0] }
}

/** "Up from £18", or what there is to say before there have been two reports. */
export function moved(company: Listing): string {
  const words = priceMove(company).replace(/^, /, '')
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'One report so far'
}

/** What each share has cost on average. Those brought from The Grind have become more of them since, and may have cost less than a pound. */
export const paidEach = ({ paid, price, qty }: Holding) => (paid === undefined ? price : paid / qty)
export const paidWords = (each: number) => `${each > 0 && each < 1 ? 'under £1' : money(each)} each`

export const howMany = (qty: number) => `${qty.toLocaleString('en-GB')} ${qty === 1 ? 'share' : 'shares'}`
export const pays = (cashflow: number) => (cashflow > 0 ? `${money(cashflow)} a payday` : cashflow < 0 ? `cost ${money(-cashflow)} a payday` : 'pay nothing')
export const endedWords = ({ kind, price }: Ending) => (kind === 'bust' ? 'Went bust' : `Bought for ${money(price)} a share`)
