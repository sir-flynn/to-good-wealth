import { useId, useState, type ReactNode } from 'react'
import { TwoLines } from '../afford/TwoLines'
import { money } from '../../net/money'
import type { CasinoCard, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { BET_NAMES, covers, oddsOf, placesFor, winOf } from '../logic/casino'
import type { ActionSender } from '../turn/useAction'
import styles from './Casino.module.css'
import { Choices } from './Choices'

interface Props extends ActionSender { casino: CasinoCard; me: Player; /** The button that walks away, which looks like all the others. */ children: ReactNode }

/** Which bet, what it is on and how much. Pressing an amount spins the wheel, and nothing is chosen for the player that costs money. */
export function CasinoTable({ casino: { bets, stakes, spins, table, most }, me, act, busy, children }: Props) {
  const [option, setOption] = useState(0)
  const [on, setOn] = useState(1)
  const label = useId()
  const bet = bets[option]
  if (spins <= 0 || !bet) return <Choices>{children}</Choices>
  if (most <= 0) return <Choices stacked={false} note="You have won all that one evening can bring. Another bet could only lose.">{children}</Choices>
  const places = placesFor(bet.kind)
  const spin = (amount: number) => act({ type: 'bet', option, qty: on, amount })
  const capped = [...stakes, table].some((stake) => winOf(bet, stake, most) < stake * bet.pays)
  return (
    <div className={styles.bets}>
      <div className={styles.choice} role="group" aria-label="Which bet">
        {bets.map((each, i) => (
          <Button key={each.kind} className={styles.option} aria-pressed={i === option} disabled={busy} onClick={() => { setOption(i); setOn(1) }}>
            <TwoLines detail={oddsOf(each)}>{BET_NAMES[each.kind]}</TwoLines>
          </Button>
        ))}
      </div>
      {bet.kind === 'number' ? (
        <p className={styles.number}>
          <label htmlFor={label}>Your number</label>
          <select id={label} className={styles.select} value={on} disabled={busy} onChange={(event) => setOn(Number(event.target.value))}>
            {places.map((place) => <option key={place} value={place}>{place}</option>)}
          </select>
        </p>
      ) : (
        <div className={styles.choice} role="group" aria-label="Which numbers">
          {places.map((place) => (
            <Button key={place} className={styles.option} aria-pressed={place === on} disabled={busy} onClick={() => setOn(place)}>{covers(bet.kind, place)}</Button>
          ))}
        </div>
      )}
      <Choices stacked={false} note={capped && `One evening can win ${money(most)} more at most, so some of these pay less than ${bet.pays} to 1.`}>
        <div className={styles.stakes}>
          {stakes.map((stake) => {
            const short = stake - me.cash
            return (
              <Button key={stake} disabled={short <= 0 && busy} aria-disabled={short > 0 || undefined} onClick={() => spin(stake)}>
                <TwoLines detail={short > 0 ? `${money(short)} short` : `to win ${money(winOf(bet, stake, most))}`}>Bet {money(stake)}</TwoLines>
              </Button>
            )
          })}
        </div>
        <div className={styles.stakes}>
          {table > 0 && (
            <Button disabled={busy} onClick={() => spin(table)}>
              <TwoLines detail={`to win ${money(winOf(bet, table, most))}`}>Bet the {money(table)} on the table</TwoLines>
            </Button>
          )}
          {children}
        </div>
      </Choices>
    </div>
  )
}
