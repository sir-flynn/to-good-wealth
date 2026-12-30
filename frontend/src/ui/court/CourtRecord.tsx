import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Column, Columns } from '../common/Column'
import text from '../common/text.module.css'
import { casesOf, deed, nameOf, progressOf, verdictOf } from '../logic/court'
import { plural } from '../logic/words'
import { CaseStory } from './CaseStory'
import styles from './Court.module.css'
import { Evidence } from './Evidence'

const HOW = 'When somebody does you harm, you may take them to court. They settle, say sorry and pay, or fight. If they fight, the court weighs three facts: one that everybody knows, and one that each side has kept to itself.'

const Case = ({ children }: { children: ReactNode }) => <li className={styles.case}>{children}</li>

/** Every case this player is in or could bring. What only they know is shown to nobody else. */
export function CourtRecord({ state, me }: { state: GameState; me: Player }) {
  const { grounds = [] } = me
  const cases = casesOf(state, me)
  const open = cases.filter(({ phase }) => phase !== 'over')
  const over = cases.filter(({ phase }) => phase === 'over').reverse()
  return (
    <Columns>
      {grounds.length > 0 && (
        <Column title="You could sue" explain={HOW}>
          <ul>
            {grounds.map(({ id, byId, what, harm, left, waits, seen }) => (
              <Case key={id}>
                <p className={text.body}>{what} It cost you {money(harm)}.</p>
                <p className={text.quiet}>{waits ? 'You cannot sue over this yet, and your time to decide has stopped.' : `You have ${plural(left, 'turn')} to decide, at the start of each.`}</p>
                <Evidence state={state} me={me} id={id} seen={seen} otherId={byId} other={nameOf(state, byId)} />
              </Case>
            ))}
          </ul>
        </Column>
      )}
      {open.length > 0 && (
        <Column title="Under way" explain={grounds.length ? undefined : HOW}>
          <ul>
            {open.map((suit) => {
              const suing = suit.fromId === me.id
              const otherId = suing ? suit.toId : suit.fromId
              return (
                <Case key={suit.id}>
                  <p><strong>{suing ? `You against ${nameOf(state, otherId)}` : `${nameOf(state, otherId)} against you`}</strong></p>
                  <p className={text.body}>{suing ? suit.what : deed(suit, state)}</p>
                  <p className={text.quiet}>{progressOf(suit, state, me)}</p>
                  <Evidence state={state} me={me} id={suit.id} seen={suit.seen} otherId={otherId} other={nameOf(state, otherId)} />
                </Case>
              )
            })}
          </ul>
        </Column>
      )}
      {over.length > 0 && (
        <Column title="Over and done with">
          <ul>
            {over.map((suit) => (
              <Case key={suit.id}>
                <p><strong>{verdictOf(suit, state, me)?.title}</strong></p>
                <CaseStory suit={suit} state={state} me={me} />
              </Case>
            ))}
          </ul>
        </Column>
      )}
    </Columns>
  )
}
