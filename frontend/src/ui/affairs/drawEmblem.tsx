import type { Card } from '../../net/protocol'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'

export const drawEmblem = (card: Card) => <Emblem name={emblemOf(card)} square />
