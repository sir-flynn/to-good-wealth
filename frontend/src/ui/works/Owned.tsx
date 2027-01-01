import { useEffect, useRef, useState } from 'react'
import { money } from '../../net/money'
import type { GameAction, GameState, Holding, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { ownedLine, restOutHere } from '../logic/balanceSheet'
import { askedNews, canManage, manageShut, ownedOutHere, underWay, type Asked } from '../logic/owning'
import { Entry } from '../money/Entry'
import type { ActionSender } from '../turn/useAction'
import { HoldingSheet } from './HoldingSheet'
import styles from './Owned.module.css'
import { OwnedItem } from './OwnedItem'
import { useSheet } from './useSheet'

interface Props extends ActionSender { state: GameState; me: Player }

/** Everything a player owns in The Good Life, each with what may be done with it now. */
export function Owned({ state, me, act, busy }: Props) {
  const [asked, setAsked] = useState<Asked>()
  const said = useRef<HTMLParagraphElement>(null)
  const things = ownedOutHere(me)
  const rest = restOutHere(me)
  const open = canManage(state, me)
  const shut = manageShut(state, me)
  const working = underWay(things)
  const news = asked ? askedNews(asked, state, me) : null
  // Whatever was asked for has been done, so its sheet has nothing more to offer.
  const { chosen, show, close, isSettled } = useSheet(things, open && !news)

  // The button that led here may have gone with what was sold, so bring keyboard users to what happened.
  useEffect(() => {
    if (news && document.activeElement === document.body) said.current?.focus()
  }, [news])

  const manage = ({ id }: Holding) => {
    setAsked(undefined)
    show(id)
  }
  const ask = (what: Omit<Asked, 'turnNo'>, action: GameAction) => {
    if (!isSettled()) return
    setAsked({ turnNo: state.turnNo, ...what })
    act(action)
  }
  return (
    <>
      <p ref={said} tabIndex={-1} role="status" className={news ? `${text.note} ${styles.said}` : text.hidden}>{news}</p>
      {things.length > 0 && shut && <p className={text.quiet}>{shut}</p>}
      {open && working && <p className={text.quiet}>One job at a time: nothing else can be started until {working.name} is finished.</p>}
      {things.length + rest.length === 0 && <p className={text.quiet}>Only your cash, so far. Land on a venture to buy a stake in a hotel.</p>}
      <ul data-many>
        {things.map((holding) => <OwnedItem key={holding.id} holding={holding} line={ownedLine(state, holding)} open={open} onManage={() => manage(holding)} />)}
        {rest.map(({ id, label, detail, value }) => <Entry key={id} stacked picture={id === 'home' ? 'home' : 'pot'} label={label} figure={money(value)} detail={detail} />)}
      </ul>
      {chosen && (
        <HoldingSheet
          holding={chosen}
          state={state}
          me={me}
          busy={busy}
          onClose={close}
          onImprove={(option, sum) => ask({ before: chosen, sum }, { type: 'improve', holdingId: chosen.id, option })}
          onSell={(count, sum) => ask({ before: chosen, sum, sold: count }, { type: 'quickSale', holdingId: chosen.id, ...(chosen.kind === 'shares' && { qty: count }) })}
        />
      )}
    </>
  )
}
