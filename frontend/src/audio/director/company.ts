import { find, type Change, type Cue } from './cue'

/** People and bots coming and going, and the listener choosing a dream in the lobby. */
export function companyCues({ before, after, myId }: Change): Cue[] {
  const cues: Cue[] = []
  for (const player of after.players) {
    const earlier = find(before, player.id)
    if (!earlier) cues.push({ id: player.bot ? 'lobby-bot' : 'lobby-join', at: 0 })
    else if (earlier.connected !== player.connected) cues.push({ id: player.connected ? 'lobby-join' : 'lobby-leave', at: 0, gain: 0.7 })
    else if (player.id === myId && earlier.dreamId !== player.dreamId && after.phase === 'lobby') cues.push({ id: 'lobby-dream', at: 0 })
  }
  if (before.players.some((player) => !find(after, player.id))) cues.push({ id: 'lobby-leave', at: 0 })
  return cues
}
