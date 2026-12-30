import type { Abroad, SaleTax } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { GAINS_EXPLAINED, saleLine } from '../logic/gains'

/** What the Ministry would have of a sale, said before anybody chooses. */
export const SaleNote = ({ sale, abroad }: { sale: SaleTax; abroad?: Abroad }) => <p className={text.note}>{saleLine(sale, abroad)}<Explain about="tax on what you sell">{GAINS_EXPLAINED}</Explain></p>
