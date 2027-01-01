import { useEffect, useState } from 'react'
import { useGame } from '../../../net/store'

type Papers = typeof import('./all')

const SOON_MS = 3000 // once the board has had the line

let had: Papers | undefined

/** Bills, pay slips, reports and letters are a download of their own. What fails to come is asked for again with the next of them. */
export const fetchPapers = () => import('./all').then((papers) => { had = papers }, () => {})

/** The papers, once they are here, or nothing: then the card is drawn as it was before there were any. What a card begins as it stays. */
export function usePapers(): Papers | undefined {
  const [kept] = useState(() => had)
  const joined = useGame(({ status }) => status === 'open')
  useEffect(() => {
    if (!joined || had) return // a part that fails to come has the page reload
    const timer = setTimeout(fetchPapers, SOON_MS)
    return () => clearTimeout(timer)
  }, [joined])
  return kept
}
