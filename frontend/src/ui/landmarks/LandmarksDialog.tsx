import { useEffect, useState } from 'react'
import type { GameState, Landmark, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { useGame } from '../../net/store'
import { AnswerButton } from '../common/AnswerButton'
import { Dialog } from '../common/Dialog'
import { FactList } from '../common/FactList'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { buildShut, nextPart, onOffer, partsOf } from '../logic/landmarks'
import { builtNews } from '../logic/landmarkNews'
import { useSettled } from '../turn/settled'
import { useAction } from '../turn/useAction'
import { LandmarkParts } from './LandmarkParts'
import { seenKey } from './BuildLine'
import styles from './LandmarksDialog.module.css'

interface Props { state: GameState; me: Player; onClose: () => void }

/** What the whole table can build together: the two on offer with this player's price, what is still to come and what works already. */
export function LandmarksDialog({ state, me, onClose }: Props) {
  const { landmarks = [], race } = state
  const { act, busy } = useAction()
  const refused = useGame((game) => game.error) // which is otherwise said on the board, behind this
  const [begun] = useState(() => partsOf(state, me.id))
  const news = partsOf(state, me.id) > begun ? builtNews(state, me.id, race?.worth.part ?? 0) : null
  const offered = onOffer(state)
  const finished = landmarks.filter(({ done }) => done)
  const later = landmarks.filter(({ open, done }) => !open && !done)
  const shut = buildShut(state, me)
  const part = nextPart(state, me)
  const seen = seenKey(state)
  useEffect(() => useSettled.setState({ landmarks: seen }), [seen])

  if (landmarks.length === 0) return <Dialog title="Landmarks" onClose={onClose}><p className={text.body}>There is nothing to build yet.</p></Dialog>
  return (
    <Dialog title="Landmarks" onClose={onClose}>
      <p role="status" className={news ? text.note : text.hidden}>{news}</p>
      {refused && <p role="alert" className={text.note}>{refused}</p>}
      {!news && offered.length > 0 && <p className={text.body}>Pay for a part, and {race ? `${race.worth.part} points are` : 'its points are'} yours for good. When the last part of one is paid for, it opens, and everybody gains.</p>}
      {part && (
        <div className={styles.facts}><FactList facts={[
          { label: 'Your next part', value: money(part.cost), explain: 'It goes by the best payday you have had, and each part you pay for makes the next one dearer.' },
          { label: 'Your cash', value: money(me.cash) },
          { label: 'Parts you have paid for', value: `${me.building?.bought ?? 0} of ${me.building?.most ?? 0}` },
        ]} /></div>
      )}
      {shut && <p className={`${news ? text.quiet : text.note} ${styles.shut}`}>{shut}</p>}
      {offered.map((landmark) => (
        <Section key={landmark.id} title={landmark.name}>
          <p className={text.body}>{landmark.does}</p>
          <LandmarkParts landmark={landmark} myId={me.id} />
          {part && !shut && (
            <AnswerButton
              label={`Pay for a part of ${named(landmark)}`} short={part.cost - me.cash} busy={busy}
              detail={`${money(part.cost)}, for ${race?.worth.part ?? 0} points${landmark.parts.length === landmark.of - 1 ? '. It is the last one, so it opens for everybody' : ''}`}
              onClick={() => act({ type: 'buildPart', ref: landmark.id })}
            />
          )}
        </Section>
      ))}
      {finished.length > 0 && (
        <Section title="Finished, and working for everybody">
          {finished.map((landmark) => <div key={landmark.id} className={styles.done}><p><strong>{landmark.name}.</strong> <span className={text.body}>{landmark.does}</span></p><LandmarkParts landmark={landmark} myId={me.id} /></div>)}
        </Section>
      )}
      {later.length > 0 && !state.encore && (
        <Section title="Still to come">
          {later.map(({ id, name, does }) => <p key={id}><strong>{name}.</strong> <span className={text.body}>{does}</span></p>)}
        </Section>
      )}
    </Dialog>
  )
}

const named = ({ name }: Landmark) => name.replace(/^The /, 'the ')
