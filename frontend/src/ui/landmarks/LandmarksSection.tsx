import type { GameState } from '../../net/protocol'
import { Button } from '../common/Button'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { onOffer, partsSoFar } from '../logic/landmarks'
import { useOpenPanel } from '../panels'

/** How far the landmarks on offer have come, and the way to all of them. */
export function LandmarksSection({ state }: { state: GameState }) {
  const open = useOpenPanel()
  if (!state.landmarks?.length) return null
  const offered = onOffer(state)
  return (
    <Section title="Landmarks">
      {offered.length === 0 ? <p className={text.body}>Nothing is on offer now.</p> : offered.map((landmark) => <p key={landmark.id}><strong>{landmark.name}.</strong> <span className={text.body}>{partsSoFar(landmark)}.</span></p>)}
      <Button aria-haspopup="dialog" onClick={() => open('landmarks')}>See the landmarks</Button>
    </Section>
  )
}
