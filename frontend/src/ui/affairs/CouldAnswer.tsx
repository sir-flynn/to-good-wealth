import type { Fact } from '../common/FactList'
import { Rows } from '../table/Rows'

/** For an onlooker, who has nothing to press: what could be answered, and for what. */
export const CouldAnswer = ({ answers }: { answers: Fact[] }) => <div role="group" aria-label="What they can answer"><Rows rows={answers} /></div>
