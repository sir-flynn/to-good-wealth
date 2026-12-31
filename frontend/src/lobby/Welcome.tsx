import { useEffect, useState, type FormEvent } from 'react'
import { PastGamesButton } from '../choosing/PastGames'
import { invitedRoom, isWholeCode, tidyCode } from '../net/invite'
import { useGame } from '../net/store'
import { privacyLink } from '../privacy/address'
import { entered, useReelOpen } from '../reel/door'
import { Invitation } from '../reel/Invitation'
import { MapCreditsButton } from '../scene/world/MapCreditsButton'
import { CornerTools } from '../settings/CornerTools'
import { Logo } from '../ui/Logo'
import { HelpButton } from '../ui/help/HelpButton'
import { useLayout } from '../ui/useLayout'
import { Connecting } from './Connecting'
import { Field } from './Field'
import { GoodNight } from './GoodNight'
import { Panel } from './Panel'
import { NAME_LENGTH } from './playerName'
import { useEntry } from './useEntry'
import styles from './Welcome.module.css'

const submitting = (action: () => void) => (event: FormEvent) => {
  event.preventDefault()
  action()
}

export function Welcome() {
  const layout = useLayout()
  const connecting = useGame((game) => game.status !== 'idle')
  const error = useGame((game) => game.error)
  const bed = useGame((game) => game.bed)
  const entry = useEntry()
  const [invited] = useState(invitedRoom)
  const [entering] = useState(() => useReelOpen.getState().entering)
  useEffect(entered, [])
  const [code, setCode] = useState(invited)
  const joining = isWholeCode(code)
  const invitation = isWholeCode(invited) && !error // once it fails, the code can be corrected below

  return (
    <>
      <div className={styles.settings}><CornerTools /></div>
      <Panel as="main" className={styles.welcome}>
        <header className={styles.head}>
          <h1 className={styles.logo}><Logo variant="full" /></h1>
          <p className={styles.pitch}>
            Escape The Grind, see the world and buy your dream. A board game for two to six, bots included.
          </p>
          {!connecting && !bed && <Invitation className={styles.reel} />}
        </header>

        {connecting ? <Connecting /> : bed ? <GoodNight code={bed} /> : (
          <>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <form className={styles.primary} onSubmit={submitting(() => (joining ? entry.join(code) : entry.create()))}>
              <Field
                ref={entry.nameRef}
                label="Your name"
                value={entry.name}
                problem={entry.problemWith('name')}
                maxLength={NAME_LENGTH}
                autoComplete="nickname"
                autoFocus={entering || layout === 'laptop'}
                enterKeyHint="go"
                onChange={(event) => entry.setName(event.target.value)}
              />
              {invitation && <button type="submit" className="button button-primary">Join game {invited}</button>}
              <button type="button" className={`button ${joining ? '' : 'button-primary'}`} onClick={entry.create}>
                {invitation ? 'Create my own game' : 'Create a game'}
              </button>
            </form>

            {!invitation && (
              <form className={styles.join} onSubmit={submitting(() => entry.join(code))}>
                <Field
                  ref={entry.codeRef}
                  label="Or join with a code"
                  value={code}
                  problem={entry.problemWith('code')}
                  className={styles.code}
                  autoCapitalize="characters"
                  enterKeyHint="go"
                  onChange={(event) => setCode(tidyCode(event.target.value))}
                />
                <button type="submit" className={`button ${joining ? 'button-primary' : ''}`}>Join</button>
              </form>
            )}
          </>
        )}

        <p className={styles.free}>Free to play.</p>
        <p className={styles.links}>
          <HelpButton className={styles.link} />
          <PastGamesButton className={styles.link} />
          <a className={styles.link} href={privacyLink()}>Privacy</a>
          <a className={styles.link} href="/licences.txt" target="_blank">Licences</a>
          <MapCreditsButton className={styles.link} />
        </p>
      </Panel>
    </>
  )
}
