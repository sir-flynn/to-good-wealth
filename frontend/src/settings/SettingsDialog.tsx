import { useLayoutEffect, useRef } from 'react'
import { audio } from '../audio'
import { useGame } from '../net/store'
import { setTips, useTips } from '../ui/guide/tips'
import { TableChoices } from '../ui/players/TableChoices'
import { TurnBar } from '../ui/turn/TurnBar'
import { NowPlaying } from './NowPlaying'
import { QualityChoice } from './QualityChoice'
import { useSettings } from './store'
import { TownVisits } from './TownVisits'
import { Switch } from './Switch'
import { Volume } from './Volume'
import { WorldChoice } from './WorldChoice'
import styles from './Settings.module.css'

export function SettingsDialog({ inGame, onClose }: { inGame?: boolean; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { sky, weather, reducedMotion, master, music, musicOn, ambience, effects, muted, set } = useSettings()
  const { state, myId } = useGame()
  const tips = useTips((kept) => !kept.off)

  // A layout effect, so it closes while still in the page and focus returns to the button.
  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="settings-title"
      onCancel={(event) => {
        if (event.target !== dialog.current) return // from a sheet opened within this one, which closes alone
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id="settings-title">Settings</h2>
          <button type="button" className={styles.close} onClick={onClose}>Close</button>
        </header>
        <div className={styles.body}>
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
          <WorldChoice />
          <fieldset className={styles.group}>
            <legend>Help</legend>
            <Switch label="Tips for a first game" note={tips ? 'Each comes once, when you need it.' : 'Turn them on to have them all again.'} checked={tips} onChange={setTips} />
          </fieldset>
          {inGame && state && myId && (
            <fieldset className={styles.group}>
              <legend>This game</legend>
              <TableChoices state={state} myId={myId} onClose={onClose} />
            </fieldset>
          )}
        </div>
        <TurnBar onClose={onClose} />
      </div>
    </dialog>
  )
}
