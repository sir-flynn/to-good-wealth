import type { ReactNode } from 'react'
import { audio } from '../audio'
import { useGame } from '../net/store'
import { Button } from '../ui/common/Button'
import { setTips, useTips } from '../ui/guide/tips'
import { HelpButton } from '../ui/help/HelpButton'
import { Opened } from '../ui/table/Opened'
import { besidePicture } from '../ui/table/besidePicture'
import { TableChoices } from '../ui/players/TableChoices'
import { NowPlaying } from './NowPlaying'
import { QualityChoice } from './QualityChoice'
import { useSettings } from './store'
import { TownVisits } from './TownVisits'
import { Switch } from './Switch'
import { Volume } from './Volume'
import styles from './Settings.module.css'

export interface SettingsProps {
  inGame?: boolean
  /** Before a game, where nothing is lost by leaving. */
  inLobby?: boolean
  /** To what has no button of its own on a small window. */
  ways?: ReactNode
  onClose(): void
  /** What there is to choose of the real world, in a build that has it. */
  children?: ReactNode
}

/** The picture stays in view beside it, so that a change to it can be seen as it is made. */
export function SettingsSheet({ inGame, inLobby, ways, onClose, children }: SettingsProps) {
  const { sky, weather, reducedMotion, master, music, musicOn, ambience, effects, muted, set } = useSettings()
  const { state, myId, send } = useGame()
  const tips = useTips((kept) => !kept.off)
  return (
    <Opened title="Settings" at={besidePicture} onClose={onClose}>
      {ways && <div className={styles.ways}>{ways}</div>}
      <fieldset className={styles.group}>
        <legend>Sound</legend>
        <Switch label="Mute everything" checked={muted} onChange={(on) => set({ muted: on })} />
        <NowPlaying />
        <Volume label="Overall" value={master} disabled={muted} onChange={(v) => set({ master: v })} onRelease={() => audio.play('ui-confirm')} />
        <Volume label="Music" value={music} disabled={muted || !musicOn} onChange={(v) => set({ music: v })} />
        <Volume label="Background" value={ambience} disabled={muted} onChange={(v) => set({ ambience: v })} />
        <Volume label="Effects" value={effects} disabled={muted} onChange={(v) => set({ effects: v })} onRelease={() => audio.play('ui-confirm')} />
      </fieldset>
      <QualityChoice />
      <fieldset className={styles.group}>
        <legend>Sky</legend>
        <Switch
          label="Day and night"
          note={sky === 'cycle' ? 'A full day passes every 90 seconds.' : 'Staying at dusk.'}
          checked={sky === 'cycle'}
          onChange={(on) => set({ sky: on ? 'cycle' : 'dusk' })}
        />
        <Switch
          label="Weather"
          note={weather ? 'Breeze, haze, rain and the odd storm.' : 'Always clear.'}
          checked={weather}
          onChange={(on) => set({ weather: on })}
        />
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Motion</legend>
        <Switch
          label="Reduce motion"
          note="Shorter, calmer movement of the camera and pieces."
          checked={reducedMotion}
          onChange={(on) => set({ reducedMotion: on })}
        />
      </fieldset>
      <TownVisits />
      {children}
      <fieldset className={styles.group}>
        <legend>Help</legend>
        <Switch label="Tips for a first game" note={tips ? 'Each comes once, when you need it.' : 'Turn them on to have them all again.'} checked={tips} onChange={setTips} />
        {!inGame && <HelpButton className={`button ${styles.alone}`} />}
      </fieldset>
      {inGame && state && myId && (
        <fieldset className={styles.group}>
          <legend>This game</legend>
          <TableChoices state={state} myId={myId} onClose={onClose} />
        </fieldset>
      )}
      {inLobby && (
        <fieldset className={styles.group}>
          <legend>This game</legend>
          <Button className={styles.alone} cue="ui-cancel" onClick={() => send({ type: 'leave' })}>Leave the lobby</Button>
        </fieldset>
      )}
    </Opened>
  )
}
