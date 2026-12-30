import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'

/** Beside a player's money, for as long as it lasts. When it might stop is not for anybody to know. */
export const CarNote = ({ me }: { me: Player }) => me.car?.ticking ? <p className={text.note}>The engine is ticking.</p> : null
