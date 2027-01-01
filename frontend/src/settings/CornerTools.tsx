import { useState } from 'react'
import { Icon } from '../ui/common/Icon'
import { HowToPlay } from '../ui/help/HowToPlay'
import styles from './CornerTools.module.css'
import { MuteButton } from './MuteButton'
import { SettingsButton, SettingsIcon } from './SettingsButton'
import { SettingsDialog } from './SettingsDialog'
import { useWide } from './useWide'

/** Help, sound and settings for the screens before a game. Where there is less room the settings stand alone, with the other two in them. What is open stays when the window changes. */
export function CornerTools({ inLobby }: { inLobby?: boolean }) {
  const roomy = useWide()
  const [shown, setShown] = useState<'help' | 'settings' | 'all' | null>(null)
  const close = () => setShown(null)
  return (
    <>
      <div className={styles.tools}>
        {roomy ? (
          <>
            {inLobby && <button type="button" className={styles.open} aria-label="How to play" title="How to play" aria-haspopup="dialog" onClick={() => setShown('help')}><Icon name="help" size={22} weight={8} /></button>}
            <MuteButton />
            <SettingsButton onOpen={() => setShown('settings')} />
          </>
        ) : <button type="button" className={styles.open} aria-label="Settings, sound and help" aria-haspopup="dialog" onClick={() => setShown('all')}><SettingsIcon /></button>}
      </div>
      {shown === 'help' && <HowToPlay onClose={close} />}
      {(shown === 'settings' || shown === 'all') && <SettingsDialog inLobby={shown === 'all' && inLobby} onClose={close} />}
    </>
  )
}
