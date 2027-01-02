import { apart } from '../../net/apart'
import { useRef } from 'react'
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
  // The list, or what there is to choose from in one kind of present. Each takes the other's place, so each has to settle before it is pressed.
  const { open, toggle, whenSettled, goTo } = useUnfold<'list' | GiftKind>()
  const ref = useRef<HTMLDivElement>(null)
  const notePlace = useKeepPlace(ref)
  const offers = (me.giving ?? []).filter(({ toId }) => toId === to.id)
  const news = sentNews(to, me)
  if (offers.length === 0 && !news) return null
  const send = (kind: GiftKind, choice?: string) => act({ type: 'gift', toId: to.id, option: GIFTS[kind].option, ...(choice && { ref: choice }) })
  const picked = offers.find(({ kind }) => kind === open)
  return (
    <div ref={ref} tabIndex={-1} className={styles.gifts} onFocus={notePlace}>
      {news && <p className={text.quiet}>{news}</p>}
      {offers.length > 0 && <Button aria-expanded={open !== null} onClick={() => toggle(open ?? 'list')}>{open ? 'No present' : <>Send <bdi>{to.name}</bdi> a present</>}</Button>}
      {open && offers.length > 0 && (
        <div ref={goTo} tabIndex={-1} className={styles.choices} role="group" aria-label={picked ? GIFTS[picked.kind].name : `A present for ${apart(to.name)}`}>
          {picked ? (
            <>
              <p className={text.quiet}>{picked.kind === 'weekend' ? 'Which place?' : 'Which one?'} {picked.cost > 0 ? `It costs ${money(picked.cost)}.` : 'You made the pot, so it costs nothing.'}</p>
              {choicesOf(picked.kind, me, to).map(({ id, name }) => (
                <Button key={id} className={styles.choice} disabled={busy} onClick={() => whenSettled(() => send(picked.kind, id))}>{name}</Button>
              ))}
              <Button className={styles.choice} onClick={() => whenSettled(() => toggle('list'))}>Something else</Button>
            </>
          ) : (
            <>
              <p className={text.quiet}>If <bdi>{to.name}</bdi> keeps it, they forgive anything they could take you to court for.</p>
              {offers.map(({ kind, cost }) => {
                const several = kind === 'weekend' || kind === 'garden'
                return (
                  <AnswerButton
                    key={kind}
                    label={GIFTS[kind].name}
                    detail={`${cost > 0 ? money(cost) : 'Free'}. ${GIFTS[kind].does}`}
                    short={cost - me.cash}
                    busy={busy}
                    onClick={() => whenSettled(() => (several ? toggle(kind) : send(kind)))}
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
