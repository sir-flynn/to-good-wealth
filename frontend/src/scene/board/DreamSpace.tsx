import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { dreamAhead, dreamReady, dreamSpace } from '../../ui/logic/dreamRoute'
import { useLayout } from '../../ui/useLayout'
import { useShown } from '../../ui/turn/useShown'
import { Label } from '../labels/Label'
import { JOINT, RINGS, tileOf } from '../layout'
import { LAMP } from './finishes'
import { buildOutline } from './geometry'

const RAISED = 0.013
const FRAMES = [1, 0.78, 0.56] // across the space, as a share of it

/** Marks the space where a player who has the money and the stamps can buy their dream. */
export function DreamSpace() {
  const state = useGame(s => s.state)
  return state && <Found state={state} />
}

function Found({ state }: { state: GameState }) {
  const { shown } = useShown(state)
  const myId = useGame(s => s.myId)
  const me = shown.players.find(({ id }) => id === myId)
  // a phone held upright has no room for this label beside a card's own
  const named = useLayout() !== 'portrait' || shown.phase !== 'card'
  return me && dreamReady(shown, me) && <Marked pos={dreamSpace(shown, me)} ahead={named ? dreamAhead(shown, me) : null} />
}

function Marked({ pos, ahead }: { pos: number; ahead: string | null }) {
  const frames = useMemo(() => FRAMES.map(share => buildOutline((RINGS.outer.pitch - JOINT) * share)), [])
  const glow = useMemo(() => new MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.2 }), [])
  useEffect(() => () => { frames.forEach(frame => frame.dispose()); glow.dispose() }, [frames, glow])
  const [x, y, z] = tileOf('outer', pos).position
  return (
    <>
      {frames.map((frame, i) => <mesh key={i} geometry={frame} material={glow} position={[x, y + RAISED, z]} />)}
      {ahead && <Label at={[x, y + 0.55, z]} title="Your dream" more={ahead} lit />}
    </>
  )
}
