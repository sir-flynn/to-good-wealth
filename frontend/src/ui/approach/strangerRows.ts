import type { Approach } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { clueFacts } from '../logic/approach'
import { capital } from '../logic/relying'

/** The clues where the sum that is promised stands above them as a figure, so that what is left to say of it is how sure they are. */
export const strangerRows = (approach: Approach): Fact[] =>
  clueFacts(approach).map((fact, i) => (approach.clues[i].key === 'promise' ? { ...fact, label: 'They say it is', value: capital(approach.clues[i].text) } : fact))
