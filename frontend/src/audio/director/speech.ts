import type { Player } from '../../net/protocol'
import { find, nearness, type Change, type Cue } from './cue'

/** Seconds for the stage to come up, from one phrase to the next, for the last one, and for the applause. */
const OPENS = 0.7
const PHRASE = 0.95
const CLOSE = 1.15
const CLAPS = 2.4

/** The least anybody gives in The Good Life. */
const LEAST = 50_000
const FEWEST = 2
const MOST = 6

/** Milliseconds a new stamp is left to itself first, for its owner and for everyone else. */
const AFTER_STAMP = { mine: 1700, theirs: 1000 }

export interface Speech {
  giver: Player
  /** How many phrases it has. */
  phrases: number
  /** Milliseconds until it begins, from when the gift is made. */
  begins: number
}

/** A phrase more each time the gift doubles. */
export const phrasesFor = (cost: number) => Math.min(MOST, FEWEST + Math.max(0, Math.floor(Math.log2(cost / LEAST))))

/** When each phrase starts, when the applause does and when it is over, in seconds. */
export function courseOf(phrases: number) {
  const starts = Array.from({ length: phrases }, (_, i) => OPENS + i * PHRASE)
  const applause = starts[phrases - 1] + CLOSE
  return { starts, applause, ends: applause + CLAPS }
}

/** Which sound each phrase is, and how loud. */
export const phraseCue = (i: number, phrases: number, mine: boolean) => ({ id: i === phrases - 1 ? 'speech-close' : 'speech', gain: mine ? 0.9 : 0.55 })
export const applauseGain = (phrases: number, mine: boolean) => (0.2 + phrases * 0.07) * (mine ? 1 : 0.6)

/** The speech for a gift that has just been made in The Good Life, if there has been one. */
export function speechIn({ before, after, myId }: Change): Speech | null {
  const { card, phase, turnId } = after
  if (phase === 'over' || card?.kind !== 'giving' || !card.taken) return null
  if (before.card?.id === card.id && before.card.taken) return null
  const giver = find(after, turnId)
  if (giver?.ring !== 'outer') return null
  const stamped = giver.stamps.length > (find(before, turnId)?.stamps.length ?? giver.stamps.length)
  return { giver, phrases: phrasesFor(card.cost ?? 0), begins: stamped ? AFTER_STAMP[giver.id === myId ? 'mine' : 'theirs'] : 0 }
}

/**
 * The gift itself, and music for whoever made it once the clapping starts. The stage plays the speech, to keep time with its light. With
 * reduced motion there is only a still picture, so the speech is heard from here.
 */
export function speechCues(change: Change, at: number): Cue[] {
  const speech = speechIn(change)
  if (!speech) return []
  const { giver, phrases, begins } = speech
  const mine = giver.id === change.myId
  const { starts, applause } = courseOf(phrases)
  const when = (seconds: number) => at + begins + seconds * 1000
  const cues: Cue[] = [{ id: 'giving', at, gain: nearness(giver.id, change.myId) }]
  if (mine) cues.push({ id: 'boost', at: at + 700 }, { id: 'sting-giving', at: when(applause) })
  if (!change.calm) return cues
  return [...cues, ...starts.map((start, i) => ({ ...phraseCue(i, phrases, mine), at: when(start) })), { id: 'win-applause', at: when(applause), gain: applauseGain(phrases, mine) }]
}
