import type { ReactNode } from 'react'
import { ArrivedMoment } from './arrived'
import { ChooseMoment } from './choose'
import { dealtAs } from './dealt'
import { MovingMoment } from './moving'
import { OpeningMoment } from './opening'
import { PausedMoment } from './paused'
import type { Moment, StageProps } from './props'
import { RollMoment } from './roll'
import { WatchMoment } from './watch'

export const STAGES: Record<Moment, (props: StageProps) => ReactNode> = {
  paused: PausedMoment, opening: OpeningMoment, arrived: ArrivedMoment, moving: MovingMoment, roll: RollMoment, choose: ChooseMoment, watch: WatchMoment,
  card: dealtAs('card'), letter: dealtAs('letter'), sleeping: dealtAs('sleeping'), dream: dealtAs('dream'), clock: dealtAs('clock'), legacy: dealtAs('legacy'),
}
