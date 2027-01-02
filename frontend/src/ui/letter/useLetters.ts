import { useEffect, useLayoutEffect, useRef } from 'react'
import { create } from 'zustand'
import type { GameState, Letter, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { letterKey, readIn, readLetter, useRead } from '../logic/slips/read'

const RETRY_MS = 3000
const TOO_SOON = 2000 // the envelope and the post both ask, and one answer does for both
let asked = { changes: -1, at: 0 }
let answered = -1 // what had been added or changed when the last answer came

function ask() {
  const { mine, send } = useGame.getState()
  const changes = mine?.letters ?? 0
  const at = Date.now()
  if (changes === asked.changes && at - asked.at < TOO_SOON) return
  asked = { changes, at }
  send({ type: 'letters' })
}

/** A piece is on its way. Until it is there no letter may show, as it would give away what the dice did, and the post may be open just then. */
const useOnItsWay = create(() => ({ moving: false }))

/** Every letter this player has been sent, or null until they have come. They come from the server, which is asked once there is a use for them (`wanted`) and again whenever one is added or changes. */
export function useLetters(wanted = true) {
  const changes = useGame(({ mine }) => mine?.letters ?? 0)
  const online = useGame(({ status }) => status === 'open')
  const letters = useGame((game) => game.letters)
  const asks = online && (wanted || changes > 0)
  useEffect(() => { if (asks) ask() }, [asks, changes])
  useEffect(() => { if (letters) answered = asked.changes }, [letters])
  useEffect(() => { // any try may have been refused for coming too soon after others, or may have gone with a lost line
    if (!asks) return
    const again = setInterval(() => { if (useGame.getState().letters === null || answered !== changes) ask() }, RETRY_MS)
    return () => clearInterval(again)
  }, [asks, changes])
  const moving = useOnItsWay((all) => all.moving)
  const held = useRef(letters)
  useEffect(() => { if (!moving) held.current = letters }, [moving, letters])
  return moving ? held.current : letters
}

const same = (letter: Letter, { title, body }: Pick<Letter, 'title' | 'body'>) => letter.title === title && letter.body === body

/** How many letters nobody has read. One that came as a card has been read on the table. */
export function useUnreadLetters(): number {
  const state = useGame((game) => game.state)
  const me = useGame(({ state: game, myId }) => game?.players.find(({ id }) => id === myId))
  const letters = useLetters(false)
  const read = useRead((all) => (state ? readIn(all, state, me) : null))
  const card = state?.card?.from === 'ministry' && state.turnId === me?.id ? state.card : null
  const moving = useOnItsWay((all) => all.moving)
  useReadLetter(state, me, moving ? null : card)
  return letters?.letters.filter((letter) => !read?.letters.includes(letterKey(letter)) && !(card && same(letter, card))).length ?? 0
}

/** For the one who knows whether a piece moves. */
export const useHoldsPost = (moving: boolean) => useLayoutEffect(() => { useOnItsWay.setState({ moving }); return () => useOnItsWay.setState({ moving: false }) }, [moving])

/** Remembers that the letter with these words is open in front of its reader. Two may have the same ones, and then it is the newest. */
export function useReadLetter(state: GameState | null, me: Player | undefined, words: Pick<Letter, 'title' | 'body'> | null) {
  const letters = useGame((game) => game.letters)
  useReadsLetter(state, me, words ? letters?.letters.find((letter) => same(letter, words)) : undefined)
}

/** The same for one of those that were kept. */
export function useReadsLetter(state: GameState | null, me: Player | undefined, letter: Letter | undefined) {
  useEffect(() => { if (state && me && letter) readLetter(state, me, letter) }, [letter && letterKey(letter)])
}
