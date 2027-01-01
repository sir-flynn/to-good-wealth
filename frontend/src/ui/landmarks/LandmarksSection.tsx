import type { GameState } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { onOffer, partsSoFar } from '../logic/landmarks'
import { useOpenPanel } from '../panels'
import { Part } from '../players/Sheet'

/** How far the landmarks on offer have come, and the way to all of them. */
export function LandmarksSection({ state }: { state: GameState }) {
  const open = useOpenPanel()
  if (!state.landmarks?.length) return null
  const offered = onOffer(state)
  return (
    <Part title="Landmarks">
      {offered.length === 0 ? <p className={text.body}>Nothing is on offer now.</p> : offered.map((landmark) => <p key={landmark.id}><strong>{landmark.name}.</strong> <span className={text.body}>{partsSoFar(landmark)}.</span></p>)}
      <Button aria-haspopup="dialog" onClick={() => open('landmarks')}>See the landmarks</Button>
    </Part>
  )
}
