import type { Card, Legacy } from '../../net/protocol'
import text from '../common/text.module.css'
import { savedBy } from '../logic/legacy'

interface Props { card: Card; legacy?: Legacy | null; /** Whoever paid, when it is not this player. */ watching?: string }

/** On a bill or a setback that somebody's gift has halved. */
export const SavedNote = ({ card, legacy, watching }: Props) =>
  card.saved && legacy ? <p className={text.note}>{savedBy(legacy, card.saved, watching)}</p> : null
