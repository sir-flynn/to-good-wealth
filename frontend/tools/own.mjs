/** What the server sends to one player, put together as the page does it: what is theirs takes the place of what everybody is sent of it. */
export function putTogether({ state, mine }) {
  if (mine?.player) state.players = state.players.map((player) => (player.id === mine.player.id ? mine.player : player))
  if (mine?.card) state.card = mine.card
  return state
}
