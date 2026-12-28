import type { Card } from '../../net/protocol'
import { FactList } from '../common/FactList'
import { named } from '../logic/relying'

const WHY = 'What you own and what you do leaves people who count on you. After your dream they bring you their problems, and the bigger they are, the more it takes to put one right.'

/** On something that would make a group of people count on its buyer more. */
export const LiftNote = ({ card }: { card: Card }) =>
  card.lifts && !card.taken ? <FactList facts={[{ label: 'Will count on you', value: named(card.lifts), explain: WHY }]} /> : null
