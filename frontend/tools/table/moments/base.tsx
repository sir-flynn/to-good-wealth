import { money } from '../../../src/net/money'
import type { SeatSlip, Slip } from '../../../src/ui/logic/slips'
import { Answers } from '../../../src/ui/table/Answers'
import { Bars } from '../../../src/ui/table/Bars'
import { Emblem } from '../../../src/ui/table/emblems/Emblem'
import { Figures } from '../../../src/ui/table/Figures'
import { Opened } from '../../../src/ui/table/Opened'
import { PaperCard } from '../../../src/ui/table/PaperCard'
import { Rows } from '../../../src/ui/table/Rows'
import { Coming } from '../../../src/ui/table/stages/dealt'
import { Strip } from '../../../src/ui/table/Strip'
import { FactList } from '../../../src/ui/common/FactList'
import { Button } from '../../../src/ui/common/Button'
import type { Drawn } from '../moment'
import { cafe, evening, goodLife } from '../people'
import { Whole } from '../Whole'

const nothing = () => {}
const slip = (key: string, patch: Partial<Slip> & Pick<Slip, 'laptop' | 'phone'>): Slip => ({ key, rank: 'cost', words: patch.laptop, until: 'roll', ...patch })
const NEWS = {
  book: [slip('loan', { laptop: '-£30,000 student loan repaid', phone: '-£30,000 loan' })],
  shares: [slip('report', { laptop: 'New report', phone: 'New', mark: true })],
  plate: [slip('name', { laptop: 'New: it starts at 58', phone: 'New', mark: true })],
}
const seatNews = (playerId: string, laptop: string): SeatSlip => ({ ...slip(playerId, { laptop, phone: laptop }), playerId, turn: 9 })

const Deal = ({ title = cafe.title, body = cafe.body }) => (
  <PaperCard
    form="deal"
    title={title}
    emblem={<Emblem name="toast" />}
    words={body}
    figures={<>
      <Figures first={{ value: money(22_000), what: 'to pay now' }} second={{ value: money(-250), what: 'every month' }} />
      <div style={{ height: 14 }} />
      <Bars bars={[{ label: 'Full price', value: money(120_000), amount: 120_000, lent: { amount: 98_000, words: '£98,000 mortgage' } }, { label: 'Similar ones sell for', value: money(65_000), amount: 65_000 }]} />
    </>}
    answers={<Answers busy={false} answers={[{ label: 'Make an offer', onPress: nothing }, { label: 'Leave it', onPress: nothing }]} />}
  />
)

const turn = goodLife()
const grind = evening()
const deal = evening({}, { phase: 'card', card: cafe })
const theirs = goodLife({}, { turnId: 'rafe', waiting: ['rafe'] })
const LONGEST = 'Maximilian-Alexander'
const longNames = (state: typeof turn): typeof turn => ({ ...state, players: state.players.map((player, i) => ({ ...player, name: i % 2 ? 'Wilhelmina of Wapping' .slice(0, 20) : LONGEST })) })
const richest = longNames(goodLife({ cash: 123_456_789 }, { dreams: [{ ...turn.dreams[0], name: 'The park with your name on it', price: 223_456_789 }] }))
const nobody = evening({ holdings: [], finances: { passive: 0, income: 0, expenses: 0, cashflow: 0 }, cash: 0, dreamId: '' as never })

const THE_TOPS = 'the drawing has two tops and no picture of the dream, which lies there too'

/** The seven drawings that were approved, and the worst that can be put on the same table. */
/** A card whose part is still on its way, as the game lays it. */
const coming = (name: string, state: typeof turn, touched?: 'keys'): Drawn => ({
  name: `base ${name}`, state,
  show: () => <Whole state={state} touched={touched} need={300} least={300} card={<Coming dealt="card" state={state} me={state.players[0]} act={nothing} busy={false} waiting moment="a" onCarryOn={nothing} buyer={null} legacy={null} question={undefined} />} />,
})

export const moments: Drawn[] = [
  { name: 'base turn', state: turn, show: () => <Whole state={turn} slips={NEWS} />, drawing: { '1366x768': 'B-Turn', '390x844': 'B-PhoneTurn', '844x390': 'B-TurnSide' }, apart: { 'book 844x390': 'its slip rises above it, over the board' } },
  { name: 'base turn in The Grind', state: grind, show: () => <Whole state={grind} />, drawing: { '390x844': 'B-GrindPhone' } },
  {
    name: 'base deal', state: deal, show: () => <Whole state={deal} touched="keys" need={528} least={366} card={<Deal />} />,
    drawing: { '1366x768': 'B-Deal', '390x844': 'B-PhoneDeal', '844x390': 'B-PhoneSide' }, apart: { passport: THE_TOPS, shares: THE_TOPS },
  },
  {
    name: 'base money', state: grind, drawing: { '1366x768': 'B-Money' },
    show: () => (
      <Whole state={grind} opened={
        <Opened title="Bank book" closes="Close the book" onClose={nothing}>
          <FactList facts={[{ label: 'Cash', value: money(10_741), strong: true }, { label: 'Comes in', value: money(8630), explain: 'Your pay and what your things pay.' }, { label: 'Goes out', value: money(6173) }]} />
          <p style={{ color: 'var(--note)', fontWeight: 'var(--note-weight)' }}>Stays with you, {money(2457)}</p>
        </Opened>
      } />
    ),
  },
  {
    name: 'base others', state: theirs, drawing: { '1366x768': 'B-Others' },
    show: () => <Whole state={theirs} slips={{ plate: [slip('name', { laptop: '-3 A story about your family', phone: '-3' })] }} seatSlips={[seatNews('clem', 'Gave £4,000 to a children’s library'), seatNews('otti', 'Has escaped The Grind')]} />,
  },
  { name: 'base longest', state: richest, show: () => <Whole state={richest} slips={{ ...NEWS, book: [slip('a', { laptop: '-£123,456,789 went on something with a very long name', phone: '-£123,456,789' }), slip('b', { laptop: 'more', phone: 'more' })] }} /> },
  coming('card on its way', deal, 'keys'),
  coming('card of somebody else on its way', { ...goodLife({}, { turnId: 'rafe', waiting: ['rafe'], phase: 'card' }), card: cafe }),
  { name: 'base nothing at all', state: nobody, show: () => <Whole state={nobody} /> },
  {
    name: 'base strip', state: grind,
    show: () => <Whole state={grind} strip={<Strip urgent actions={<><Button>Play on</Button><Button>Pause</Button></>}>Wilhelmina of Wapping would like a pause.</Strip>} />,
  },
  {
    name: 'base story', state: deal, show: () => (
      <Whole state={deal} touched="book" story need={634} least={534} card={
        <PaperCard form="story" title="Nobody can check in" emblem={<Emblem name="suitcase" square />}
          words="Thieves have locked the computers at your hotels and would like paying. Two hundred small firms supply you, and none of them can send a bill. You were told about the backups last year, on a slide."
          answers={<Answers stacked busy={false} answers={[{ label: 'Pay every supplier today, by hand', price: '£1,340,000', onPress: nothing }, { label: 'Pay the smallest firms first', price: '£670,000', shut: true, onPress: nothing }, { label: 'Call it routine, and carry on', price: 'Free', onPress: nothing }]} />}
        />
      } />
    ),
  },
  {
    name: 'base letter', state: deal, show: () => (
      <Whole state={deal} touched="book" need={600} least={500} card={
        <PaperCard form="letter" title="Your return is due"
          words="Tax comes off your wages before you see them. Nobody takes it off the rest, so the Ministry of Brown Envelopes asks."
          figures={<Rows rows={[{ label: 'Paid to you untaxed', value: '£1,380' }, { label: 'Free of tax', value: '£1,000' }, { label: 'Tax, 40% of the rest', value: '£152', strong: true }]} />}
          answers={<Answers stacked busy={false} answers={[{ label: 'Send it and pay', price: '£152', onPress: nothing }, { label: 'Deal with it later', onPress: nothing }]} />}
        />
      } />
    ),
  },
  {
    name: 'base bill', state: deal, show: () => (
      <Whole state={deal} touched="book" need={420} least={320} card={
        <PaperCard form="bill" title="Failed its MOT" emblem={<Emblem name="car" square />} words="The mechanic drew breath through his teeth for a full nine seconds."
          figures={<Figures first={{ value: '£540', what: 'to pay now' }} />}
          answers={<Answers only busy={false} answers={[{ label: 'Pay £540', onPress: nothing }]} />}
        />
      } />
    ),
  },
]
