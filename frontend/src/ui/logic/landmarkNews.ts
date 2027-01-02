import type { GameState, Happening, Score } from '../../net/protocol'
import { inSentence } from './craze'
import { listOf } from './words'

const called = ({ landmarks = [] }: Pick<GameState, 'landmarks'>, ref: string | undefined) => landmarks.find(({ id }) => id === ref)

/** What this player has just paid for, going by the last part the board was told of. */
export function builtNews(state: GameState, myId: string, points: number): string {
  const last = state.happenings?.findLast(({ kind, playerId }) => kind === 'part-bought' && playerId === myId)
  const landmark = called(state, last?.ref)
  const what = landmark ? `a part of ${inSentence(landmark.name)}` : 'a part'
  return `You have paid for ${what}. That is ${points} points, for good.${landmark?.done ? ` It is finished: ${lower(landmark.does)}` : ''}`
}

const lower = (words: string) => words.charAt(0).toLowerCase() + words.slice(1)

/** The landmarks that others have finished, among what the board has been told. */
export const openedByOthers = ({ happenings = [], landmarks }: Pick<GameState, 'happenings' | 'landmarks'>, myId: string): Happening[] =>
  happenings.filter(({ kind, playerId, ref }) => kind === 'landmark-done' && playerId !== myId && called({ landmarks }, ref))

/** "Ada paid for the last part of the Ferry. Visiting a place costs half." */
export function openedWords(state: Pick<GameState, 'landmarks' | 'players'>, { playerId, ref }: Happening): string {
  const landmark = called(state, ref)
  if (!landmark) return ''
  const name = state.players.find(({ id }) => id === playerId)?.name ?? landmark.parts.at(-1)?.name ?? 'Somebody'
  return `${name} paid for the last part of ${inSentence(landmark.name)}. From now on, for everybody: ${lower(landmark.does)}`
}

/** What there is to tell of the part somebody played in building the table's landmarks and running its quarters, once it is all over. */
export function empireStory({ landmarks = [], quarters = [], result }: Pick<GameState, 'landmarks' | 'quarters' | 'result'>, { playerId: id }: Pick<Score, 'playerId'>, mine: boolean): string[] {
  const built = landmarks.filter(({ parts }) => parts.some(({ playerId }) => playerId === id)).map(({ name }) => inSentence(name))
  const named = (at: number) => inSentence(quarters.find((quarter) => quarter.id === at)?.name ?? `quarter ${at}`)
  const ran = (result?.quarters ?? []).filter(({ runnerId }) => runnerId === id)
  const last = ran.filter(({ wasId, strengths }) => wasId !== id && (strengths.find(({ playerId }) => playerId === id)?.money ?? 0) > 0)
  return [
    built.length > 0 && `Helped to build ${listOf(built)}`,
    ran.length > 0 && `Ran ${listOf(ran.map((quarter) => named(quarter.id)))} at the end`,
    last.length > 0 && `${mine ? 'Your' : 'Their'} last money won ${listOf(last.map((quarter) => named(quarter.id)))}`,
  ].filter((line): line is string => Boolean(line))
}
