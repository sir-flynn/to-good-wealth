import type { ReactNode } from 'react'
import type { Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Guided } from './Guided'

/** Gives tips a place, but only while their reader is there. A tip is given once, so nobody may be shown one while the game plays for them. */
export function Guide({ me: { still, asleep, connected }, children }: { me: Player; children: ReactNode }) {
  const cutOff = useGame(({ status }) => status === 'reconnecting' || status === 'connecting') // the last we heard was that they were here
  return <Guided value={connected && !still && !asleep && !cutOff}>{children}</Guided>
}
