import { useGame, useMe } from '../net/store'
import { CornerTools } from '../settings/CornerTools'
import { LobbyTable } from './LobbyTable'

export function Lobby() {
  const state = useGame((game) => game.state)
  const me = useMe()
  return state && me && <LobbyTable state={state} me={me} corner={<CornerTools inLobby />} />
}
