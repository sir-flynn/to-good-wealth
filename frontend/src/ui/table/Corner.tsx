import { useState } from 'react'
import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { MuteButton } from '../../settings/MuteButton'
import { SettingsButton, SettingsIcon } from '../../settings/SettingsButton'
import { SettingsDialog } from '../../settings/SettingsDialog'
import { Button } from '../common/Button'
import { Icon } from '../common/Icon'
import { IconButton } from '../common/IconButton'
import { useHoldsPost, useUnreadLetters } from '../letter/useLetters'
import { standingNow } from '../logic/closing'
import { scoreOf } from '../logic/standings'
import { headline } from '../logic/verdict'
import { plural } from '../logic/words'
import type { OpenPanel, PanelName } from '../panels'
import { lastWords, secondLine } from '../race/raceWords'
import styles from './Corner.module.css'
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
  /** What the Ministry or somebody grander wants answered, by the whole words of its slip. */
  asks?: string[]
  /** A piece is on its way, and nothing may say where to. */
  moving?: boolean
}

/** What is not of the game itself: the post, help, sound and settings, or one button for all of them where there is less room. */
export function Corner({ open, onSheet, asks = [], moving }: CornerProps) {
  const { places: { at }, width } = usePlaces()
  useHoldsPost(Boolean(moving))
  const unread = useUnreadLetters()
  const count = open ? unread + asks.length : 0
  const { sheet, show } = useCornerSheet(open, undefined, count)
  const news = [unread > 0 && `${plural(unread, 'letter')} unread`, ...asks.map((words) => `New: ${words}`)].filter(Boolean).join('. ')
  if (!at.tools) return null
  const wide = at.tools[2] - at.tools[0] > 2 * THUMB
  const setShown = onSheet ?? show
  return (
    <>
      <div className={styles.tools} style={{ top: at.tools[1], right: width - at.tools[2] }} data-place="tools">
        {wide ? (
          <>
            {open && <Post count={count} news={news} onClick={() => open('letters')} />}
            {open && <IconButton icon="help" label="How to play" onClick={() => open('help')} />}
            <MuteButton />
            <SettingsButton onOpen={() => setShown('settings')} />
          </>
        ) : <button type="button" className={styles.all} aria-label={`Settings, sound and help${count > 0 ? `. ${news}` : ''}`} aria-haspopup="dialog" onClick={() => setShown('all')}><SettingsIcon /><Count of={count} /></button>}
      </div>
      {sheet}
    </>
  )
}

const Count = ({ of }: { of: number }) => of > 0 && <b className={styles.count} aria-hidden="true">{of}</b>

/** The envelope. With something in it that nobody has read it is of paper, and not only an outline, and says how many there are. It is one button all along, which has the keyboard back once the post is closed. */
const Post = ({ count, news, onClick }: { count: number; news: string; onClick: () => void }) => (
  <button type="button" aria-label={count > 0 ? `${POST}. ${news}` : POST} title={POST} onClick={() => { audio.play('ui-click'); onClick() }}>
    {count > 0 ? <svg className={styles.envelope} viewBox="0 0 32 22" aria-hidden="true"><path d="M0 0H32V22H0Z" /><path d="M1 1.5 16 13 31 1.5" /></svg> : <Icon name="kind:approach" size={22} weight={7} />}
    <Count of={count} />
  </button>
)

/** What the corner opens, and how to open it. */
export function useCornerSheet(open?: OpenPanel, onClosed?: () => void, count = 0) {
  const [shown, show] = useState<Sheet | null>(null)
  const go = (panel: PanelName) => () => {
    show(null)
    open?.(panel)
  }
  const close = () => {
    show(null)
    onClosed?.()
  }
  const sheet = shown && <SettingsDialog inGame ways={shown === 'all' && open && <><Button onClick={go('letters')}>{POST}{count > 0 && <span className={styles.new}>{count} new</span>}</Button><Button onClick={go('help')}>How to play</Button></>} onClose={close} />
  return { sheet, show }
}
