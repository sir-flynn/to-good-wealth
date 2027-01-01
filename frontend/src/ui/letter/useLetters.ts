import { useEffect, useRef } from 'react'
import type { GameState, Letter, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { readIn, readLetters, useRead } from '../logic/slips/read'

const RETRY_MS = 3000
const TOO_SOON = 2000 // the envelope and the post both ask, and one answer does for both
let asked = { changes: -1, at: 0 }

function ask() {
  const { mine, send } = useGame.getState()
  const changes = mine?.letters ?? 0
  const at = Date.now()
  if (changes === asked.changes && at - asked.at < TOO_SOON) return
  asked = { changes, at }
  send({ type: 'letters' })
}

/** Every letter this player has been sent, or null until they have come. They come from the server, which is asked once there is a use for them (`wanted`) and again whenever one is added or changes. */
export function useLetters(wanted = true) {
  const changes = useGame(({ mine }) => mine?.letters ?? 0)
  const online = useGame(({ status }) => status === 'open')
  const letters = useGame((game) => game.letters)
  const waiting = letters === null
  const asks = online && (wanted || changes > 0)
  useEffect(() => { if (asks) ask() }, [asks, changes])
  useEffect(() => { // the first try may have been refused for coming too soon after others, or may have gone with a lost line
    if (!asks || !waiting) return
    const again = setInterval(ask, RETRY_MS)
    return () => clearInterval(again)
  }, [asks, waiting])
  return letters
}

const same = (letter: Letter, { title, body }: Pick<Letter, 'title' | 'body'>) => letter.title === title && letter.body === body

/** How many letters nobody has read. One that came as a card has been read on the table. While a piece moves it is what it was, as a letter would give away what the dice did. */
export function useUnreadLetters(moving = false): number {
  const state = useGame((game) => game.state)
  const me = useGame(({ state: game, myId }) => game?.players.find(({ id }) => id === myId))
  const letters = useLetters(false)
  const read = useRead((all) => (state ? readIn(all, state, me) : null))
  const card = state?.card?.from === 'ministry' && state.turnId === me?.id ? state.card : null
  useReadLetter(state, me, moving ? null : card)
  const count = letters?.letters.filter((letter) => !read?.letters.includes(letter.no) && !(card && same(letter, card))).length ?? 0
  const settled = useRef(0)
  useEffect(() => { if (!moving) settled.current = count }, [moving, count])
  return moving ? settled.current : count
}

/** Remembers that the letter with these words is open in front of its reader. */
export function useReadLetter(state: GameState | null, me: Player | undefined, words: Pick<Letter, 'title' | 'body'> | null) {
  const letters = useGame((game) => game.letters)
  const no = words ? letters?.letters.find((letter) => same(letter, words))?.no : undefined
  useEffect(() => { if (state && me && no !== undefined) readLetters(state, me, [no]) }, [no])
}
