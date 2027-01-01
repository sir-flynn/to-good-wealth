import { useLayoutEffect, useRef } from 'react'
import type { Card, GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { awayNews, decidingNews, isAway, isPlayedFor, quietNews, waitingNews } from '../logic/away'
import { lost } from '../logic/haggling'
import { mendingOf } from '../logic/mending'
import { plural } from '../logic/words'
import { useSettings } from '../../settings/store'
import { Swatch } from '../players/Swatch'
import { idleWords } from './idle'
import { LAST_SECONDS, useCountdown } from './useCountdown'
import { useWaited } from './useWaited'
import styles from './Waiting.module.css'

/** What came of it is there to read, so there is nothing left to choose. */
const isSettled = (card: Card) => Boolean(card.taken || lost(card) || card.publicity?.outcome || card.craze?.outcome || card.row?.outcome || card.approach?.reveal || card.casino?.lesson || mendingOf(card)?.outcome)

/** Who is holding things up, and how long they have left. */
export function Waiting({ state, myId }: { state: GameState; myId: string }) {
  const ids = state.phase === 'card' ? state.waiting : [state.turnId]
  const me = ids.includes(myId) && state.players.find(({ id }) => id === myId)
  const others = state.players.filter((p) => ids.includes(p.id))
  const away = others.length === 1 && isAway(others[0]) ? others[0] : null
  const seconds = useCountdown(state.deadline, away ? Infinity : LAST_SECONDS)
  const waited = useWaited(`${state.turnNo}-${state.phase}-${state.card?.id ?? ''}-${others.map(({ id }) => id).join()}`)
  const playedFor = away !== null && isPlayedFor(away, seconds)

  if (me) return seconds !== null && <LastSeconds seconds={seconds} words={idleWords(state, me)} />
  if (others.length === 0) return null
  const [one] = others.length === 1 ? others : []
  const choosing = one && !away && !one.still && !waited && state.phase === 'card' && state.card && !isSettled(state.card)
  const news = away ? awayNews(away, playedFor) : one?.still ? quietNews(one) : waited && one ? decidingNews(one, waited) : waitingNews(others)
  return (
    <p className={`${styles.waiting} ${one ? styles.one : ''}`} style={one && { background: one.colour }}>
      {!one && others.map(({ id, colour }) => <Swatch key={id} colour={colour} />)}
      <span className={choosing ? text.hidden : styles.who}>{news}</span>
      {choosing && <span className={styles.who} aria-hidden="true">{one.name} is choosing</span>}
      {seconds !== null && !playedFor && <span className={styles.time} role="timer">{seconds}s</span>}
    </p>
  )
}

/** At the foot of the card, under answers that stay where they are, while its roofline runs out. */
function LastSeconds({ seconds, words }: { seconds: number; words: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const still = useSettings(({ reducedMotion }) => reducedMotion)
  useLayoutEffect(() => {
    const card = ref.current?.closest<HTMLElement>('[data-card]')
    card?.style.setProperty('--left', `${(still ? Math.ceil(seconds / 5) * 5 : seconds) / LAST_SECONDS}`)
    return () => { card?.style.removeProperty('--left') }
  }, [seconds, still])
  return (
    <p ref={ref} className={styles.last} data-still={still || undefined}>
      <strong role="timer">{plural(seconds, 'second')} left</strong> <span>{words}</span>
    </p>
  )
}
