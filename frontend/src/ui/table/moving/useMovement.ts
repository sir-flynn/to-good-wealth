import { useEffect, useState } from 'react'
import { notYetMissing } from '../../../newRelease'
import type { Player } from '../../../net/protocol'
import type { ThingName } from '../../logic/things'
import type { Movement } from './Movement'

/** What moves as the game goes on, which comes when it comes. Without it everything is simply there. */
export function useMovement(): typeof Movement | null {
  const [Part, setPart] = useState<typeof Movement | null>(null)
  useEffect(() => { void import('./Movement').then((module) => setPart(() => module.Movement), notYetMissing) }, [])
  return Part
}

/** Which things there is something in that a player can lose. */
export const holdsOf = ({ holdings }: Pick<Player, 'holdings'>): ThingName[] =>
  [...(holdings.some(({ kind }) => kind !== 'shares') ? ['keys' as const] : []), ...(holdings.some(({ kind }) => kind === 'shares') ? ['shares' as const] : [])]
