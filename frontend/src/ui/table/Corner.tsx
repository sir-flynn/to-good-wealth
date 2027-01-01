import { useState } from 'react'
import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { MuteButton } from '../../settings/MuteButton'
import { SettingsButton, SettingsIcon } from '../../settings/SettingsButton'
import { SettingsDialog } from '../../settings/SettingsDialog'
import { Button } from '../common/Button'
import { Icon } from '../common/Icon'
import { IconButton } from '../common/IconButton'
import { standingNow } from '../logic/closing'
import { scoreOf } from '../logic/standings'
import { headline } from '../logic/verdict'
import { plural } from '../logic/words'
import type { OpenPanel, PanelName } from '../panels'
import { lastWords, secondLine } from '../race/raceWords'
import styles from './Corner.module.css'
import { Mark } from './Slip'
import { fromTop, usePlaces } from './usePlaces'

const THUMB = 44
const POST = 'What has happened, and your letters'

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

/** The settings by themselves, or with what has no button of its own. */
type Sheet = 'settings' | 'all'

export interface CornerProps {
  /** Without it, as while the points are counted, there is nothing to go to. */
  open?: OpenPanel
  /** For whoever keeps the sheet of it, as it has to outlast what this stands on. */
  onSheet?: (sheet: Sheet) => void
  /** Letters that nobody has opened yet, by the whole words of their slips. */
  letters?: string[]
}

/** What is not of the game itself: the post, help, sound and settings, or one button for all of them where there is less room. */
export function Corner({ open, onSheet, letters = [] }: CornerProps) {
  const { places: { at }, width } = usePlaces()
  const { sheet, show } = useCornerSheet(open, undefined, letters.length > 0)
  const news = letters.map((words) => `New: ${words}`).join('. ')
  if (!at.tools) return null
  const wide = at.tools[2] - at.tools[0] > 2 * THUMB
  const setShown = onSheet ?? show
  return (
    <>
      <div className={styles.tools} style={{ top: at.tools[1], right: width - at.tools[2] }} data-place="tools">
        {wide ? (
          <>
            {open && <IconButton icon="kind:approach" label={POST} news={news} onClick={() => open('letters')}>{news && <Mark />}</IconButton>}
            {open && <IconButton icon="help" label="How to play" onClick={() => open('help')} />}
            <MuteButton />
            <SettingsButton onOpen={() => setShown('settings')} />
          </>
        ) : <button type="button" className={styles.all} aria-label={`Settings, sound and help${news && `. ${news}`}`} aria-haspopup="dialog" onClick={() => setShown('all')}><SettingsIcon />{news && <Mark />}</button>}
      </div>
      {sheet}
    </>
  )
}

/** What the corner opens, and how to open it. */
export function useCornerSheet(open?: OpenPanel, onClosed?: () => void, letters = false) {
  const [shown, show] = useState<Sheet | null>(null)
  const go = (panel: PanelName) => () => {
    show(null)
    open?.(panel)
  }
  const close = () => {
    show(null)
    onClosed?.()
  }
  const sheet = shown && <SettingsDialog inGame ways={shown === 'all' && open && <><Button onClick={go('letters')}>{POST}{letters && <span className={styles.new}>New</span>}</Button><Button onClick={go('help')}>How to play</Button></>} onClose={close} />
  return { sheet, show }
}
