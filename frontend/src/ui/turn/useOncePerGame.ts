import { useEffect, useState } from 'react'
import type { GameState } from '../../net/protocol'

interface Told { code: string; turnNo: number }

/** Storage throws in some private windows, where the worst that can happen is being told again. */
function recall(key: string): Told | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as Told | null
  } catch {
    return null
  }
}

function remember(key: string, told: Told) {
  try {
    sessionStorage.setItem(key, JSON.stringify(told))
  } catch {
    // Nothing to do: see recall.
  }
}

/** Whether to say something that is worth saying on one turn of a game and no more. A rematch counts its turns afresh. */
export function useOncePerGame(key: string, wanted: boolean, { code, turnNo }: GameState): boolean {
  const [told] = useState(() => recall(key))
  const show = wanted && !(told?.code === code && told.turnNo < turnNo)
  useEffect(() => {
    if (show) remember(key, { code, turnNo })
  }, [show, key, code, turnNo])
  return show
}
