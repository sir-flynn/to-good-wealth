import { useContext, useEffect } from 'react'
import type { GameState } from '../../net/protocol'
import { Guided } from './Guided'
import { noteTold, useTips, type TipId } from './tips'

/** Whether to give somebody new a tip now. It stays for the turn on which it was first given, or for that whole game, and never comes back. */
export function useTip(id: TipId, wanted: boolean, { code, turnNo }: GameState, lasts: 'turn' | 'game' = 'turn'): boolean {
  const guided = useContext(Guided)
  const off = useTips((tips) => tips.off)
  const told = useTips((tips) => tips.told[id])
  const still = told === undefined || (told !== true && told.code === code && (lasts === 'game' ? told.turnNo <= turnNo : told.turnNo === turnNo))
  const show = guided && !off && wanted && still
  useEffect(() => { if (show && !told) noteTold(id, { code, turnNo }) }, [show, told, id, code, turnNo])
  return show
}
