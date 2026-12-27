import type { Partner, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { suits } from '../logic/fame'
import { withArticle } from '../logic/words'
import { Noticed } from './Noticed'

export function PartnerDetail({ me, partner }: { me: Player; partner: Partner }) {
  if (partner.status === 'married') {
    return (
      <>
        <p className={text.body}>You are married to {partner.name}, {withArticle(partner.job)}.</p>
        {partner.truths?.map((truth) => <p key={truth} className={text.quiet}>{truth}</p>)}
      </>
    )
  }
  return (
    <>
      <p className={text.body}>You are seeing {partner.name}, {withArticle(partner.job)}. You can marry or part at the start of your turn.</p>
      <Noticed partner={partner} />
      {me.style && <p className={text.quiet}>{suits(me.fame?.style ?? me.style)}</p>}
    </>
  )
}
