import type { Card } from '../../net/protocol'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'

/** Most hobbies are company, whatever else they are. */
export const drawEmblem = (card: Card) => <Emblem name={card.hobby && card.hobby.id !== 'bees' ? 'cups' : emblemOf(card)} square />
