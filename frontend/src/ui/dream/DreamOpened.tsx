import { DreamPicture } from '../../lobby/dreams/DreamPicture'
import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import type { Dream, DreamLife, GameState, Player } from '../../net/protocol'
import { lookAt, useBoard } from '../../scene/store'
import { SeeWhere } from '../../scene/world/SeeWhere'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { dreamSum } from '../logic/dreamLife'
import { HOW_BOUGHT, stampWords } from '../logic/dreamRoute'
import { dreamTerms } from '../logic/dreamTerms'
import { cashProgress, dreamOf, stampProgress, towardsDream } from '../logic/progress'
import { plural } from '../logic/words'
import { DreamWay } from '../money/DreamWay'
import { Cover } from '../passport/Cover'
import { usePlaces } from '../table/usePlaces'
import { Done, ToCome } from './Deeds'
import styles from './DreamOpened.module.css'

interface Props { state: GameState; me: Player; onClose: () => void }

/** The picture, taken up from the table: the dream, what it costs and brings, and the way there. Once it is theirs, what it did. */
export function DreamOpened({ state, me, onClose }: Props) {
  const dream = dreamOf(state, me)
  return (
    <Cover title="Your dream" closes="Close" as="picture" onClose={onClose}>
      {dream ? <Picture state={state} me={me} dream={dream} onClose={onClose} /> : <p className={styles.without}>You have not chosen a dream.</p>}
    </Cover>
  )
}

function Picture({ state, me, dream, onClose }: Props & { dream: Dream }) {
  const { form, tabs } = usePlaces().places
  const looking = useBoard((board) => board.viewing?.dreamId === dream.id)
  const yours = hasDream(me)
  const way = (
    <div className={styles.way}>
      {yours ? <Since me={me} dream={dream} /> : <Way state={state} me={me} dream={dream} />}
      <div className={styles.buttons}>
        <Button onClick={() => {
          lookAt(dream.id)
          onClose()
        }}>{looking ? 'Back to the board' : 'See your dream'}</Button>
        <SeeWhere placeId={dream.id} onGo={onClose} />
      </div>
    </div>
  )
  const upright = form === 'upright' // one below the other, with the way there before the small print
  return (
    <div className={styles.picture} data-form={form} data-tabs={tabs} data-yours={yours || undefined}>
      <div className={styles.whole}><DreamPicture dreamId={dream.id} /></div>
      <div className={styles.about}>
        <h2 className={styles.name}>{dream.name}</h2>
        <p className={styles.place}>{dream.location}</p>
        <p className={text.quiet}>{(yours && dream.day) || dream.blurb}</p>
        {!yours && <Price dream={dream} />}
        {upright && way}
        {dream.brings && <section className={styles.part}><h3>What it brings</h3><p>{dream.brings}</p></section>}
        {yours && me.dreamLife && <Life life={me.dreamLife} />}
      </div>
      {!upright && way}
    </div>
  )
}

function Price({ dream }: { dream: Dream }) {
  const now = priceNow(dream)
  return (
    <section className={styles.part}>
      <p className={styles.price}>{money(now)}</p>
      <p>{dream.yearly ? 'set aside' : 'deposit'} and {plural(dream.stamps, 'stamp')}</p>
      {now < dream.price && <p>It was {money(dream.price)}.</p>}
      <p className={text.quiet}>{dreamTerms(dream).value}</p>
    </section>
  )
}

/** How much of the money and the stamps is there, and how far it is round the board. */
function Way({ state, me, dream }: { state: GameState; me: Player; dream: Dream }) {
  const inner = me.ring === 'inner'
  return (
    <section className={styles.sums} aria-label="The way there">
      <p className={styles.sum}><b>{money(towardsDream(me))}</b><span>of {money(priceNow(dream))}</span></p>
      <ProgressBar value={cashProgress(me, dream)} label="Dream price in cash" />
      {me.reserved ? <p className={text.quiet}>{money(me.reserved)} of it is put down already.</p> : null}
      <p className={styles.sum}><b>{me.stamps.length}</b><span>{inner || me.stamps.length <= dream.stamps ? `of ${plural(dream.stamps, 'stamp')}` : stampWords(state, me).replace(/^\d+ /, '')}</span></p>
      <ProgressBar value={stampProgress(me, dream)} label="Passport stamps needed" />
      {inner ? <p className={text.quiet}>First you leave The Grind. Then you buy it on the board.<Explain about="buying a dream">{HOW_BOUGHT}</Explain></p> : <DreamWay state={state} me={me} />}
    </section>
  )
}

function Since({ me: { dreamLife: life }, dream }: { me: Player; dream: Dream }) {
  return (
    <section>
      <p className={styles.yours}>Yours{life && life.paydays > 0 ? `, with ${plural(life.paydays, 'payday')} since` : ''}</p>
      <p className={text.quiet}>{dreamTerms(dream).value}</p>
    </section>
  )
}

function Life({ life }: { life: DreamLife }) {
  const sum = dreamSum(life)
  return (
    <>
      <section className={styles.part}><h3>What it has done</h3>{sum && <p className={`${text.note} ${styles.total}`}>{sum}</p>}<Done life={life} /></section>
      <section className={styles.part}><h3>What is to come</h3><ToCome life={life} /></section>
    </>
  )
}
