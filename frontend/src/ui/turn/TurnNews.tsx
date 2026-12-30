import { Fragment } from 'react'
import { Fold } from '../help/Fold'
import type { NewsItem } from './useTurnNews'

/** The most pieces of news a turn opens with, letters among them. */
export const NEWS_SHOWN = 3

/** The first few pieces of news, and one line that opens the rest. */
export function TurnNews({ news, room }: { news: NewsItem[]; /** How many to show. */ room: number }) {
  const rest = news.slice(room)
  return (
    <>
      {news.slice(0, room).map(({ key, node }) => <Fragment key={key}>{node}</Fragment>)}
      {rest.length > 0 && (
        <Fold title={`${rest.length} more ${rest.length === 1 ? 'piece' : 'pieces'} of news`}>
          {rest.map(({ key, node }) => <Fragment key={key}>{node}</Fragment>)}
        </Fold>
      )}
    </>
  )
}
