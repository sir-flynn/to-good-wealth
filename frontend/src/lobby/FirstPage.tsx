import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { PastGamesButton } from '../choosing/PastGames'
import { invitedRoom, isWholeCode, tidyCode } from '../net/invite'
import { useGame } from '../net/store'
import { privacyLink } from '../privacy/address'
import { entered, useReelOpen } from '../reel/door'
import { Logo } from '../ui/Logo'
import { HowToPlay } from '../ui/help/HowToPlay'
import { useLayout } from '../ui/useLayout'
import { CodeField } from './CodeField'
import { Connecting } from './Connecting'
import { Field } from './Field'
import { GoodNight } from './GoodNight'
import { Introduction } from './Introduction'
import { NAME_LENGTH } from './playerName'
import { Rules } from './Rules'
import { useEntry } from './useEntry'
import styles from './Welcome.module.css'

const submitting = (action: () => void) => (event: FormEvent) => {
  event.preventDefault()
  action()
}

interface Props { /** Help, sound and settings. */ corner: ReactNode; /** One more of the small links, in a build with maps. */ credits: ReactNode }

/** The ways into a game, for somebody who has none yet. */
export function FirstPage({ corner, credits }: Props) {
  const layout = useLayout()
  const connecting = useGame((game) => game.status !== 'idle')
  const error = useGame((game) => game.error)
  const bed = useGame((game) => game.bed)
  const entry = useEntry()
  const [invited] = useState(invitedRoom)
  const [entering] = useState(() => useReelOpen.getState().entering)
  useEffect(entered, [])
  const [code, setCode] = useState(invited)
  const [reading, setReading] = useState(false)
  const joining = isWholeCode(code)
  const invitation = isWholeCode(invited) && !error // once it fails, the code can be corrected below

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.logo}><Logo variant="full" /></h1>
        <p className={styles.pitch}>Escape The Grind, see the world and buy your dream. A board game for two to six, bots included. <strong>Free to play.</strong></p>
      </header>
      <main className={styles.welcome} data-on="paper" aria-label="The way into a game">
        <div className={styles.inside}>
          {connecting ? <Connecting /> : bed ? <GoodNight code={bed} /> : (
            <>
              {error && <p role="alert" className={styles.error}>{error}</p>}
              <div className={styles.ways}>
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
                  {invitation && <button type="submit" className={`button button-primary ${styles.first}`}>Join game {invited}</button>}
                  <button type="button" className={`button ${joining ? '' : `button-primary ${styles.first}`}`} onClick={entry.create}>
                    {invitation ? 'Create my own game' : 'Create a game'}
                  </button>
                </form>
                {!invitation && (
                  <div className={styles.second}>
                    <form className={styles.join} onSubmit={submitting(() => entry.join(code))}>
                      <CodeField
                        ref={entry.codeRef}
                        label="Or join with a code"
                        value={code}
                        problem={entry.problemWith('code')}
                        enterKeyHint="go"
                        onChange={(event) => setCode(tidyCode(event.target.value))}
                      />
                      <button type="submit" className={`button ${joining ? 'button-primary' : ''}`}>Join</button>
                    </form>
                  </div>
                )}
                <div className={styles.learn}>
                  <Introduction />
                  <Rules onOpen={() => setReading(true)} />
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      <footer className={styles.small}>
        <PastGamesButton className={`${styles.link} ${styles.kept}`} />
        <a className={styles.link} href={privacyLink()}>Privacy</a>
        <a className={styles.link} href="/licences.txt" target="_blank">Licences</a>
        {credits}
      </footer>
      <div className={styles.corner}>{corner}</div>
      {reading && <HowToPlay onClose={() => setReading(false)} />}
    </div>
  )
}
