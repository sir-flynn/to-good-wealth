import { Suspense } from 'react'
import type { Card, GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { partOf } from '../../part'
import { PartBoundary } from '../../PartBoundary'
import paper from '../card/YesOrNo.module.css'
import text from '../common/text.module.css'
import { settledWords, stillToSay } from '../logic/backing'
import { QuarterList } from '../quarters/QuarterList'
import { PaperCard } from '../table/PaperCard'
import type { ActionSender } from '../turn/useAction'

/** It is asked once, when a game is over but for the count, and is fetched in the last lap. */
export const LastQuestion = partOf(() => import('./LastQuestion'), 'LastQuestion')

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** The last question of all, put to everybody at once: which quarter the money they have left stands behind. */
export function Backing(props: Props) {
  const backing = useGame((game) => game.mine?.backing)
  return <LastMoney {...props} backing={backing} />
}

export function LastMoney(props: Props & { /** Only this player knows it. */ backing?: Mine['backing'] }) {
  const { card, state, me, backing } = props
  if (stillToSay(state, me.id, { backing })) return <PartBoundary problem="The last question did not load. Reload to see it."><Suspense><LastQuestion {...props} /></Suspense></PartBoundary>
  return (
    <PaperCard form="report" title={card.title} words={
      <div className={paper.told}>
        <p className={text.note} role="status">{settledWords(state, me, backing)}</p>
        <p>As things stand, before anybody's money is counted:</p>
        <QuarterList state={state} me={me} />
      </div>
    } />
  )
}
