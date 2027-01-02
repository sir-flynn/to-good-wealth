import { useEffect, useState } from 'react'
import { audio } from '../audio'
import { copyInvite } from './shareInvite'

const THANKS_MS = 2_500

/** Copies the way into a room. `copied` is null until it has been tried, and again a little after it worked. */
export function useCopyInvite(code: string) {
  const [copied, setCopied] = useState<boolean | null>(null)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(null), THANKS_MS)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    const done = await copyInvite(code)
    audio.play(done ? 'ui-copy' : 'ui-error')
    setCopied(done)
  }
  return { copied, copy }
}
