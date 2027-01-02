import { useEffect, useState } from 'react'
import type { GameState, Landmark, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { useGame } from '../../net/store'
import { AnswerButton } from '../common/AnswerButton'
import text from '../common/text.module.css'
import { buildShut, nextPart, onOffer, partsOf } from '../logic/landmarks'
import { builtNews } from '../logic/landmarkNews'
import { Page, Pages, Part } from '../table/Pages'
import { Opened } from '../table/Opened'
import { Rows } from '../table/Rows'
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

  if (landmarks.length === 0) return <Opened title="Landmarks" look="flag" onClose={onClose}><Pages><Page><p>There is nothing to build yet.</p></Page></Pages></Opened>
  return (
    <Opened title="Landmarks" look="flag" onClose={onClose}>
      <Pages>
        <Page>
          <p role="status" className={news ? text.note : text.hidden}>{news}</p>
          {refused && <p role="alert" className={text.note}>{refused}</p>}
          <Part title="Landmarks" titled>
            {!news && offered.length > 0 && <p>Pay for a part, and {race ? `${race.worth.part} points are` : 'its points are'} yours for good. When the last part of one is paid for, it opens, and everybody gains.</p>}
            {part && (
              <Rows rows={[
                { label: 'Your next part', value: money(part.cost), explain: 'Four of the best payday you have had, so it goes up only when that does.' },
                { label: 'Your cash', value: money(me.cash) },
                { label: 'Parts you have paid for', value: `${me.building?.bought ?? 0} of ${me.building?.most ?? 0}` },
              ]} />
            )}
            {shut && <p className={news ? text.quiet : text.note}>{shut}</p>}
          </Part>
          {finished.length > 0 && (
            <Part title="Finished, and working for everybody">
              {finished.map((landmark) => <div key={landmark.id} className={styles.done}><p><strong>{landmark.name}.</strong> {landmark.does}</p><LandmarkParts landmark={landmark} myId={me.id} /></div>)}
            </Part>
          )}
        </Page>
        <Page>
          {offered.map((landmark) => (
            <Part key={landmark.id} title={landmark.name}>
              <p>{landmark.does}</p>
              <LandmarkParts landmark={landmark} myId={me.id} />
              {part && !shut && (
                <AnswerButton
                  label={`Pay for a part of ${named(landmark)}`} short={part.cost - me.cash} busy={busy}
                  detail={`${money(part.cost)}, for ${race?.worth.part ?? 0} points${landmark.parts.length === landmark.of - 1 ? '. It is the last one, so it opens for everybody' : ''}`}
                  onClick={() => act({ type: 'buildPart', ref: landmark.id })}
                />
              )}
            </Part>
          ))}
          {later.length > 0 && !state.encore && (
            <Part title="Still to come">
              {later.map(({ id, name, does }) => <p key={id}><strong>{name}.</strong> {does}</p>)}
            </Part>
          )}
        </Page>
      </Pages>
    </Opened>
  )
}

const named = ({ name }: Landmark) => name.replace(/^The /, 'the ')
