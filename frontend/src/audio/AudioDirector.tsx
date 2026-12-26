import { useEffect } from 'react'
import { direct } from './director/direct'
import { useUnlock } from './useUnlock'

/** Mounted once in App. Draws nothing. */
export function AudioDirector() {
  useUnlock()
  useEffect(direct, [])
  return null
}
