import { useRef, useState } from 'react'
import { money } from '../../net/money'
import type { GameState, GiftKind, Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { useUnfold } from '../common/useUnfold'
import { choicesOf, GIFTS, sentNews } from '../logic/gifts'
import { useAction } from '../turn/useAction'
import { useKeepPlace } from '../turn/useKeepPlace'
import styles from './SendGift.module.css'

interface Props { state: GameState; me: Player; to: Player }

/** Something for another player, whenever the server says that this one may send it, and what became of the last. */
export function SendGift({ me, to }: Props) {
  const { act, busy } = useAction()
  const { open, toggle, whenSettled, goTo } = useUnfold<'gifts'>()
  const [picking, setPicking] = useState<GiftKind | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const notePlace = useKeepPlace(ref)
  const offers = (me.giving ?? []).filter(({ toId }) => toId === to.id)
  const news = sentNews(to, me)
  if (offers.length === 0 && !news) return null
  const send = (kind: GiftKind, choice?: string) => act({ type: 'gift', toId: to.id, option: GIFTS[kind].option, ...(choice && { ref: choice }) })
  const picked = offers.find(({ kind }) => kind === picking)
  return (
    <div ref={ref} tabIndex={-1} className={styles.gifts} onFocus={notePlace}>
      {news && <p className={text.quiet}>{news}</p>}
      {offers.length > 0 && <Button aria-expanded={open !== null} onClick={() => { setPicking(null); toggle('gifts') }}>{open ? 'No present' : `Send ${to.name} a present`}</Button>}
      {open && offers.length > 0 && (
        <div ref={goTo} tabIndex={-1} className={styles.choices} role="group" aria-label={picked ? GIFTS[picked.kind].name : `A present for ${to.name}`}>
          {picked ? (
            <>
              <p className={text.quiet}>{picked.kind === 'weekend' ? 'Which place?' : 'Which one?'} It costs {money(picked.cost)}.</p>
              {choicesOf(picked.kind, me, to).map(({ id, name }) => (
                <Button key={id} className={styles.choice} disabled={busy} onClick={() => send(picked.kind, id)}>{name}</Button>
              ))}
              <Button className={styles.choice} onClick={() => setPicking(null)}>Something else</Button>
            </>
          ) : (
            <>
              <p className={text.quiet}>If {to.name} keeps it, they forgive anything they could take you to court for.</p>
              {offers.map(({ kind, cost }) => {
                const several = kind !== 'builder'
                return (
                  <AnswerButton
                    key={kind}
                    label={GIFTS[kind].name}
                    detail={`${money(cost)}. ${GIFTS[kind].does}`}
                    short={cost - me.cash}
                    busy={busy}
                    onClick={() => whenSettled(() => (several ? setPicking(kind) : send(kind)))}
                  />
                )
              })}
            </>
          )}
        </div>
      )}
    </div>
  )
}
