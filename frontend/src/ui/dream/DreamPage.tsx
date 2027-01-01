import type { Dream, DreamLife } from '../../net/protocol'
import { SeeWhere } from '../../scene/world/SeeWhere'
import { Column, Columns } from '../common/Column'
import text from '../common/text.module.css'
import { dreamSum } from '../logic/dreamLife'
import { Done, ToCome } from './Deeds'

/** What a dream has done for whoever has it, and what is still to come, as a part of the balance sheet. It goes when the old frame does: the picture of it has all of this. */
export function DreamPage({ dream, life, onGo }: { dream: Dream; life: DreamLife; /** They set off for where it really is. */ onGo?: () => void }) {
  const sum = dreamSum(life)
  return (
    <Columns>
      <Column title="What it has done">
        <p className={text.body}>{dream.brings}</p>
        {sum && <p className={text.note}>{sum}</p>}
        <Done life={life} />
        <SeeWhere placeId={dream.id} onGo={onGo} />
      </Column>
      <Column title="What is to come"><ToCome life={life} /></Column>
    </Columns>
  )
}
