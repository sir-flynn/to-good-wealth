import { type CSSProperties, useState } from 'react'
import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { MuteButton } from '../../settings/MuteButton'
import { SettingsButton } from '../../settings/SettingsButton'
import { SettingsDialog } from '../../settings/SettingsDialog'
import { useSettings } from '../../settings/store'
import { Button } from '../common/Button'
import { Icon } from '../common/Icon'
import { IconButton } from '../common/IconButton'
import { standingNow } from '../logic/closing'
import { scoreOf } from '../logic/standings'
import { headline } from '../logic/verdict'
import { plural } from '../logic/words'
import type { OpenPanel } from '../panels'
import { lastWords, secondLine } from '../race/RaceLine'
import styles from './Corner.module.css'
import { Opened } from './Opened'
import { fromTop, usePlace, usePlaces } from './usePlaces'

const THUMB = 44
const ALL = 'What has happened'

/** The flag, with the whole race behind it, and how this player stands in its name. */
export function Flag({ state, me, open }: { state: GameState; me: Player; open: OpenPanel }) {
  const { places: { at, form } } = usePlaces()
  const { race, encore } = state
  const mine = scoreOf(state, me.id)
  const box = at.flag
  if (!box || !race || (!mine && !encore)) return null
  const last = lastWords(state)
  const winner = encore && headline({ ...state, scores: state.result?.scores, winnerId: state.result?.winnerIds[0] ?? '' }, me.id)
  const hand = mine?.inHand ? ` and ${mine.inHand} in hand` : ''
  const stands = winner || `${last ?? `The flag is at ${race.flag}`}. You have ${plural(mine?.total ?? 0, 'point')}${hand}, ${standingNow(state, me.id)}`
  const [left, top, right, bottom] = box
  return (
    <button
      type="button"
      className={styles.flag}
      style={fromTop([Math.min(left, right - THUMB), top, right, bottom])}
      data-last={last || encore ? true : undefined}
      aria-haspopup="dialog"
      aria-label={`${stands}. ${secondLine(state, me)}`}
      onClick={() => {
        audio.play('ui-click')
        open('race')
      }}
    >
      <Icon name="flag" size={form === 'laptop' ? 24 : 20} weight={9} />
      <span className={last || encore ? styles.words : styles.number}>{encore ? form === 'laptop' ? 'How it ended' : 'The end' : form === 'upright' ? last?.split(' ')[0] ?? race.flag : last ?? race.flag}</span>
    </button>
  )
}

/** What is not of the game itself: what has happened, help, sound and settings, or one button for all of them where there is less room. */
export function Corner({ open }: { open: OpenPanel }) {
  const style = usePlace('tools')
  const { places: { at } } = usePlaces()
  const [shown, setShown] = useState<'all' | 'settings' | null>(null)
  if (!style || !at.tools) return null
  const show = (next: typeof shown) => {
    audio.play(next ? 'ui-panel-open' : 'ui-panel-close')
    setShown(next)
  }
  if (at.tools[2] - at.tools[0] > 2 * THUMB) return (
    <div className={styles.tools} style={style}>
      <IconButton icon="kind:approach" label={ALL} onClick={() => open('table')} />
      <IconButton icon="help" label="How to play" onClick={() => open('help')} />
      <MuteButton />
      <SettingsButton inGame />
    </div>
  )
  return (
    <div className={styles.tools} style={style as CSSProperties}>
      <button type="button" className={styles.all} aria-label="Settings, sound and help" aria-haspopup="dialog" onClick={() => show('all')}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7H12M18 7H21M3 17H6M12 17H21M12 4H18V10H12ZM6 14H12V20H6Z" /></svg>
      </button>
      {shown === 'all' && <All open={open} onSettings={() => show('settings')} onClose={() => setShown(null)} />}
      {shown === 'settings' && <SettingsDialog inGame onClose={() => show(null)} />}
    </div>
  )
}

/** Everything of the corner in words, for where it has one button. */
function All({ open, onSettings, onClose }: { open: OpenPanel; onSettings: () => void; onClose: () => void }) {
  const { muted, set } = useSettings()
  const go = (panel: 'table' | 'help') => {
    onClose()
    open(panel)
  }
  return (
    <Opened title="Settings, sound and help" onClose={onClose}>
      <div className={styles.list}>
        <Button onClick={() => go('table')}>{ALL}</Button>
        <Button onClick={() => go('help')}>How to play</Button>
        <Button onClick={() => set({ muted: !muted })}>{muted ? 'Turn sound on' : 'Mute all sound'}</Button>
        <Button onClick={onSettings}>Settings</Button>
      </div>
    </Opened>
  )
}
