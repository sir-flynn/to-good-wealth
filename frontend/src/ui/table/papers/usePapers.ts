import { useEffect, useState } from 'react'
import { useGame } from '../../../net/store'

type Papers = typeof import('./all')

const SOON_MS = 3000 // once the board has had the line

let had: Papers | undefined

/** Bills, pay slips, reports and letters are a download of their own. What fails to come is asked for again with the next of them. */
export const fetchPapers = () => import('./all').then((papers) => { had = papers }, () => {})

const isJoined = ({ status }: { status: string }) => status === 'open' // a part that fails to come has the page reload

/** Before there are any, from whatever is there as a game begins and before every roll. */
export function useFetchPapers() {
  const joined = useGame(isJoined)
  useEffect(() => {
    if (!joined || had) return
    const timer = setTimeout(fetchPapers, SOON_MS)
    return () => clearTimeout(timer)
  }, [joined])
}

/** The papers, or nothing for the moment that they are on their way: then the card is drawn as it was before there were any. */
export function usePapers(): Papers | undefined {
  const [papers, setPapers] = useState(had)
  const joined = useGame(isJoined)
  useEffect(() => {
    if (joined && !papers) void fetchPapers().then(() => setPapers(had))
  }, [joined, papers])
  return papers
}
