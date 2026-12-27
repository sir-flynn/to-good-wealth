import type { Fame } from '../../net/protocol'
import { Column, Columns } from '../common/Column'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { signed } from '../logic/fame'

const RULES =
  'Mistakes cost more after other mistakes. The same sort of answer three times running looks like an act. Having given something back softens a bad day, and so does a steady partner. Anything you hide may come out later, and costs more when it does.'

/** What sort of public figure somebody is, what moves their reputation, and how they have done so far. */
export function ReputationStory({ fame: { name, about, why, past } }: { fame: Fame }) {
  return (
    <Columns>
      <Column title={name}>
        <p className={text.body}>{why}</p>
        <p className={text.body}>{about}</p>
      </Column>
      <Column title="What moves it"><p className={text.quiet}>{RULES}</p></Column>
      {past.length > 0 && (
        <Column title="So far"><FactList facts={[...past].reverse().map(({ title, change, lesson }) => ({ label: title, value: signed(change), explain: lesson }))} /></Column>
      )}
    </Columns>
  )
}
