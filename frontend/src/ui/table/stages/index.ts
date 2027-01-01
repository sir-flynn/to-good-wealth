import type { ReactNode } from 'react'
import { CardMoment } from './card'
import { ChooseMoment } from './choose'
import { ClockMoment } from './clock'
import { DreamMoment } from './dream'
import { LegacyMoment } from './legacy'
import { LetterMoment } from './letter'
import { MovingMoment } from './moving'
import { OpeningMoment } from './opening'
import { PausedMoment } from './paused'
import type { Moment, StageProps } from './props'
import { RollMoment } from './roll'
import { SleepingMoment } from './sleeping'
import { WatchMoment } from './watch'

export const STAGES: Record<Moment, (props: StageProps) => ReactNode> = {
  paused: PausedMoment, dream: DreamMoment, clock: ClockMoment, legacy: LegacyMoment, opening: OpeningMoment, moving: MovingMoment,
  roll: RollMoment, choose: ChooseMoment, watch: WatchMoment, sleeping: SleepingMoment, letter: LetterMoment, card: CardMoment,
}
