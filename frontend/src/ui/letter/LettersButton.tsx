import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { useOpenPanel } from '../panels'

/** The way to every letter the Ministry has sent this player, once there is one. */
export function LettersButton() {
  const any = useGame(({ mine }) => Boolean(mine?.letters))
  const open = useOpenPanel()
  return any ? <Button aria-haspopup="dialog" onClick={() => open('letters')}>Letters from the Ministry</Button> : null
}
