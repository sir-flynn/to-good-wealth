import type { Player } from '../../net/protocol'
import { LetterNews } from '../letter/LetterNews'

/** How a registration for VAT turned out, until its reader rolls. */
export const VATNews = ({ me: { name, vat } }: { me: Player }) => (vat?.news ? <LetterNews news={vat.news} to={name} /> : null)
