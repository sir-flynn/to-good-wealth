import { useEffect, useState } from 'react'
import { money } from '../../net/money'
import type { GameState, Opened } from '../../net/protocol'
import text from '../common/text.module.css'
import type { FinalePage } from '../logic/finale'
import { quarterCalled } from '../logic/quarters'
import { Swatch } from '../players/Swatch'
import styles from './QuartersPage.module.css'

interface Props { page: Extract<FinalePage, { kind: 'quarters' }>; state: GameState; myId: string; still: boolean }

/** The four quarters opened one after another, each with who had it, whose money came and who has it now, over totals that climb. */
export function QuartersPage({ page: { ms, opened, tables }, state, myId, still }: Props) {
  const [reached, setReached] = useState(0)
  const open = still ? opened.length : reached
  useEffect(() => {
    if (still || reached >= opened.length) return
    const timer = setTimeout(() => setReached(reached + 1), ms / (opened.length + 2)) // with as long again at the end to take it in
    return () => clearTimeout(timer)
  }, [still, reached, opened.length, ms])

  const colourOf = (id: string) => state.players.find((player) => player.id === id)?.colour ?? 'var(--mauve)'
  const table = tables[open] ?? []
  const nameOf = (id: string | undefined) => (id === myId ? 'You' : tables[0]?.find(({ playerId }) => playerId === id)?.name ?? 'Somebody who left')
  return (
    <>
      <h1>The four quarters</h1>
      <ul className={styles.quarters}>
        {opened.map((quarter, i) => {
          const shown = i < open
          return (
            <li key={quarter.id} className={`${shown ? '' : styles.shut} ${i === open - 1 && !still ? styles.newest : ''}`}>
              <p className={styles.top}>
                <strong>{quarterCalled(state, quarter.id)?.name ?? `Quarter ${quarter.id}`}</strong>
                {shown && <span className={styles.runner}>{quarter.runnerId && <Swatch colour={colourOf(quarter.runnerId)} />}{quarter.runnerId ? nameOf(quarter.runnerId) : 'Nobody'}</span>}
              </p>
              <p className={styles.figures}>{shown ? told(quarter, nameOf) : 'Still shut.'}{shown && <span className={styles.next}> {nextTo(quarter, nameOf)}</span>}</p>
            </li>
          )
        })}
      </ul>
      <ol className={styles.table} aria-label="Points so far">
        {table.map(({ playerId, name, total }) => (
          <li key={playerId} className={playerId === opened[open - 1]?.runnerId ? styles.gained : undefined}>
            <Swatch colour={colourOf(playerId)} /><span>{playerId === myId ? 'You' : name}</span><b className={text.figure}>{total}</b>
          </li>
        ))}
      </ol>
    </>
  )
}

/** What opening it changed, what won it and how much of that was last money. Whose it is stands above. */
function told({ wasId, runnerId, strengths }: Opened, nameOf: (id: string | undefined) => string): string {
  const won = strengths.find(({ playerId }) => playerId === runnerId)
  const { pays = 0, money: last = 0 } = won ?? {}
  return [
    wasId && (wasId === runnerId ? 'Kept.' : runnerId ? `Taken from ${nameOf(wasId).replace(/^You$/, 'you')}.` : `${nameOf(wasId)} had it.`),
    won && `${money(pays)} a payday${last > 0 ? `, ${last >= pays ? 'all' : money(last)} of it last money` : ''}.`,
  ].filter(Boolean).join(' ')
}

/** Whoever came next or, where nobody won it, the two who were level. */
const nextTo = ({ runnerId, strengths }: Opened, nameOf: (id: string | undefined) => string): string =>
  strengths.filter(({ playerId }) => playerId !== runnerId).slice(0, runnerId ? 1 : 2).map(({ playerId, pays }) => `${nameOf(playerId)}: ${money(pays)}.`).join(' ')
