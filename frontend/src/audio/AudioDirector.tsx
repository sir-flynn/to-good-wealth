import { useEffect } from 'react'
import { direct } from './director/direct'

/** Mounted once in App. Draws nothing. */
export function AudioDirector() {
  useEffect(direct, [])
  return null
}
