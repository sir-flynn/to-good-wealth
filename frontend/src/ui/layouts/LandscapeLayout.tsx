import { useRef } from 'react'
import { useCover } from '../../scene/useCover'
import { GoalLine } from '../closing/GoalLine'
import { useNewDream } from '../closing/useDreamNews'
import { Tools } from '../common/Tools'
import { useLegacyNews } from '../craze/useLegacyNews'
import { useLongRead } from '../craze/useLongRead'
import { isBeingGiven } from '../logic/craze'
import { isCrowded } from '../logic/decisions'
import { DreamReady } from '../money/DreamReady'
import { MoneyButton } from '../money/MoneyButton'
import { PassportButton } from '../passport/PassportButton'
import { TurnButton } from '../players/TurnButton'
import { ActionPanel } from '../turn/ActionPanel'
import { WorldLine } from '../world/WorldLine'
import styles from './LandscapeLayout.module.css'
import type { LayoutProps } from './props'

/** Board on the left, one full-height column of money and moves under the right thumb. */
export function LandscapeLayout({ state, me, moving, open }: LayoutProps) {
  const column = useRef<HTMLDivElement>(null)
  useCover(column, 'right')
  const dream = useNewDream(state, me)
  const { legacy } = useLegacyNews(state, me)
  const crowded = !moving && !dream && !legacy && isCrowded(state, me)
  const long = useLongRead(state, me, moving) || crowded
  const gift = legacy !== null || isBeingGiven(state)
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <TurnButton state={state} myId={me.id} open={open} />
        <Tools open={open} />
      </header>
      <div className={styles.goal}><GoalLine state={state} me={me} open={open} /><WorldLine state={state} open={open} /></div>
      <div ref={column} className={`${styles.column} ${long ? styles.roomy : gift ? styles.gift : ''}`}>
        <div className={styles.bar}>
          <MoneyButton state={state} me={me} open={open} />
          <PassportButton state={state} me={me} open={open} />
        </div>
        <DreamReady state={state} me={me} />
        <ActionPanel state={state} me={me} moving={moving} />
      </div>
    </div>
  )
}
