import { create } from 'zustand'
import type { DreamId, Ring } from '../net/protocol'
import { useGame } from '../net/store'
import { director, type Subject, type Visit } from './camera/director'
import type { Insets } from './camera/framing'
import type { Shot } from './camera/shot'
import { look, seatsIn, type Viewing } from './seats'
import type { Spot } from './spaces'
import { useGuide } from './town/guide'

interface BoardState {
  /** The space to light for each player: where the piece stands or, once its dice have settled, where it is going. */
  marked: Record<string, Spot>
  /** Players whose dice or piece are still moving. */
  moving: string[]
  hovered: Spot | null
  tapped: Spot | null
  /** The dream being looked at closely: in the lobby, when a piece lands by it, on request, or once it is won. */
  viewing: Viewing | null
  /** The house is. */
  house: boolean
  /** This player has pressed what is being looked at, or the button for it, so it stays in view while others play. */
  looking: boolean
  /** A dream that this player has asked to see closely, and whose model is still being made. The camera stays where it is until then. */
  coming: DreamId | null
  /** The lobby's panels are folded away, so that the model of a dream can be turned round. */
  alone: boolean
  /** Whether the whole bay is in view rather than the board as it is played. */
  wide: boolean
  /** What the table hides at each edge, once it has said so, for the camera and whatever keeps clear as it does. */
  cover: Insets | null
  /** Goes up each time the player asks for the whole board again, after turning it by hand or looking at a dream. */
  recentred: number
  /** Where the introductory reel stands the camera; null in a game. */
  shot: Shot | null
  /** Goes up when the reel goes to another moment, so that the pieces are put down there rather than walking. */
  jumps: number
  /** Goes up each time the player turns the board or zooms in a game, after which nobody need say how. */
  turned: number
  /** Whether there is a picture yet, or ever will be. */
  picture: 'loading' | 'drawn' | 'failed'
}

/** What the scene is showing, as opposed to what the server says. */
export const useBoard = create<BoardState>()(() => ({
  marked: {}, moving: [], hovered: null, tapped: null, viewing: null, house: false, looking: false, coming: null, alone: false, wide: false, cover: null, recentred: 0, shot: null, jumps: 0, turned: 0, picture: 'loading',
}))

/** Whether the camera is close to something beside the board. */
export const isClose = ({ viewing, house }: Pick<BoardState, 'viewing' | 'house'>) => viewing !== null || house

/** What this player looks at of their own accord is theirs to keep until their own piece is thrown for. */
const isKept = (playerId: string) => useBoard.getState().looking && playerId !== useGame.getState().myId

/** A player's dice or piece have set off. The camera leaves whichever dream it was looking at, unless a player who waits has asked for it, and the wide view when they are this player's own. */
export function departed(playerId: string) {
  if (useBoard.getState().moving.includes(playerId)) return
  useBoard.setState(s => ({ moving: [...s.moving, playerId] }))
  if (!isKept(playerId)) leaveAll()
  if (playerId === useGame.getState().myId) callOff() // it is their move now, and the camera stays for it
  if (playerId === useGame.getState().myId || director.visit?.why === 'mine') director.leave('board')
}

/** Dice were thrown for a piece that does not travel. A dream's own card keeps the camera; anything else gives it back. */
export function thrownInstantly(playerId: string) {
  if (playerId === useGame.getState().myId) callOff()
  if (useGame.getState().state?.card?.kind !== 'dream' && !isKept(playerId)) leaveAll()
}

export function arrived(playerId: string, spot: Spot) {
  useBoard.setState(s => ({
    moving: s.moving.filter(id => id !== playerId),
    marked: { ...s.marked, [playerId]: spot },
  }))
}

export const mark = (playerId: string, spot: Spot) =>
  useBoard.setState(s => ({ marked: { ...s.marked, [playerId]: spot } }))

export function removed(playerId: string) {
  useBoard.setState(s => {
    const { [playerId]: _, ...marked } = s.marked
    return { marked, moving: s.moving.filter(id => id !== playerId) }
  })
}

export function recentre() {
  callOff()
  useBoard.setState(s => ({ recentred: s.recentred + 1, viewing: null }))
  director.leave('board', 'dream', 'house', 'town')
}

/** Looks closely at a dream where it stands, or at the whole board again. A dream that is only being tried out is not settled. */
export function view(dreamId: DreamId | null, settled = true) {
  if (dreamId === null) {
    useBoard.setState({ viewing: null })
    director.leave('dream')
    return
  }
  if (director.visit?.subject.kind === 'place') return // a piece that lands by a dream does not bring a traveller home
  const { viewing } = useBoard.getState()
  director.ask({ kind: 'dream', ...look(seatsIn(useGame.getState().state), viewing, dreamId, settled) }, 'asked')
}

/** What the camera was last sent to look at by this player. */
let own: Visit | null = null

/** Says whether a dream can be seen closely just now, for as long as there is a canvas to see it in. */
export const showable: { current: ((dreamId: DreamId) => boolean) | null } = { current: null }
const isShowable = (dreamId: DreamId) => showable.current?.(dreamId) ?? useBoard.getState().picture !== 'loading' // without a picture there is nothing to wait for

/** What becomes of a press once its dream is there. */
let pressed: (() => void) | null = null
/** Whoever has waited this long is doing something else by now, and would be taken away from it. They can press again. */
const WAITS_MS = 30_000
let patience: ReturnType<typeof setTimeout> | undefined

/** One press is one movement: the camera sets off when there is something to go to, and not before. */
function onceThere(dreamId: DreamId, go: () => void) {
  if (isShowable(dreamId)) {
    callOff()
    return go()
  }
  callOff()
  patience = setTimeout(callOff, WAITS_MS)
  pressed = go
  useBoard.setState({ coming: dreamId })
}

/** The dream that was waited for is there, so the press that asked for it is answered. */
export function hasCome() {
  const go = pressed
  callOff()
  go?.()
}

/** Nobody waits for a dream or a town any more: they have thought better of it, or asked for something else. */
export function callOff() {
  forgetDream()
  if (useGuide.getState().wish) useGuide.setState({ wish: null })
}

function forgetDream() {
  clearTimeout(patience)
  pressed = null
  if (useBoard.getState().coming) useBoard.setState({ coming: null })
}

/** This player has pressed a dream or the house, or the button for one: the camera goes there, or back again if it is there already. A dream that is still being made is gone to once it is there, unless it is pressed again. */
export function lookAt(what: DreamId | 'house') {
  const { viewing, house, looking, coming } = useBoard.getState()
  if (what === coming) return callOff()
  if (what === 'house' ? house : viewing?.dreamId === what) {
    callOff()
    return looking ? lookBack() : leaveAll()
  }
  if (director.visit?.subject.kind === 'place') return
  if (what !== 'house') return onceThere(what, () => goTo({ kind: 'dream', ...look(seatsIn(useGame.getState().state), useBoard.getState().viewing, what, true) }))
  callOff()
  goTo({ kind: 'house' })
}

function goTo(subject: Subject) {
  if (director.visit?.subject.kind === 'place') return
  own = director.ask(subject, 'asked')
  useBoard.setState({ looking: director.visit === own })
}

/** This player has seen enough of what they asked for. The dream on a card that is up meanwhile comes next. */
export function lookBack() {
  if (useBoard.getState().looking) own?.end()
}

/** Whoever asked for it, nothing is looked at closely any more. */
function leaveAll() {
  view(null)
  director.leave('house')
}

/** Folds the lobby's panels away from the dream in view, or has them back. Either way the camera finds its own place again. */
export function lookAlone(alone: boolean) {
  if (!alone) callOff()
  useBoard.setState(s => (s.alone === alone ? {} : { alone, recentred: s.recentred + 1 }))
}

/** Folds them away for a dream once it is there, and the camera goes to it in the same moment. Pressed again meanwhile, all stays as it is. */
export function lookClosely(dreamId: DreamId) {
  if (useBoard.getState().coming === dreamId) return callOff()
  onceThere(dreamId, () => {
    if (globalThis.document?.querySelector('dialog[open]')) return // it stands among the papers, and would be folded away with them
    view(dreamId)
    lookAlone(true)
  })
}

/** A card about a dream shows it by itself, which ranks below whatever this player asked to see, and waits for that. Returns how to let it go. */
export function showDream(dreamId: DreamId): () => void {
  if (director.visit?.subject.kind === 'place') return () => {}
  return director.ask({ kind: 'dream', ...look(seatsIn(useGame.getState().state), useBoard.getState().viewing, dreamId, true) }, 'theirs').end
}

/** The whole bay, or the board as it is played again. It stays wide until the player's own dice are thrown. */
export function lookWide(wide: boolean) {
  callOff()
  if (!wide) director.leave('board')
  else if (director.visit?.subject.kind !== 'place') director.ask({ kind: 'board', view: 'wide' }, 'asked')
}

/** `viewing`, `house`, `wide` and `looking` are what the director says they are. The same dream on the same plot stays the same object, so that nothing is drawn afresh for it. */
director.watch(visit => {
  const seen = visit?.subject.kind === 'dream' ? visit.subject : null
  const wide = visit?.subject.kind === 'board' && visit.subject.view === 'wide'
  const house = visit?.subject.kind === 'house'
  const looking = visit !== null && visit === own
  const board = useBoard.getState()
  if (visit?.why === 'asked') callOff() // they have gone somewhere else meanwhile
  if (board.wide !== wide || board.house !== house || board.looking !== looking) useBoard.setState({ wide, house, looking })
  useBoard.setState(({ viewing }) => {
    if (viewing?.dreamId === seen?.dreamId && viewing?.plot === seen?.plot) return {}
    return { viewing: seen && { dreamId: seen.dreamId, plot: seen.plot } }
  })
})
useGuide.subscribe(({ wish }, before) => { if (wish && wish !== before.wish) forgetDream() }) // a town is waited for in its place
useBoard.subscribe(({ shot, picture, coming }, before) => {
  if (coming && picture === 'failed') hasCome()
  if (!shot !== !before.shot) director.setReel(shot !== null)
})

const same = (a: Spot | null, b: Spot | null) => a?.ring === b?.ring && a?.pos === b?.pos

export function hover(spot: Spot) {
  if (!same(useBoard.getState().hovered, spot)) useBoard.setState({ hovered: spot })
}

/** The pointer has left this ring; whatever it has already moved on to in the other one stays. */
export const unhover = (ring: Ring) =>
  useBoard.setState(s => (s.hovered?.ring === ring ? { hovered: null } : s))

export function tap(spot: Spot | null) {
  useBoard.setState(s => ({ tapped: same(s.tapped, spot) ? null : spot }))
}

/** True until the dice have settled and the piece has arrived, so the card can wait for them. */
export const useBoardBusy = () => useBoard(s => s.moving.length > 0)
