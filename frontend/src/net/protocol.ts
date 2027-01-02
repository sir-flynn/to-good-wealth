// Wire contract with the Go server. Mirrors backend/internal/game/types.go; change both together.

export type Phase = 'lobby' | 'roll' | 'choose' | 'card' | 'over'
export type Ring = 'inner' | 'outer'
export type SpaceKind =
  | 'payday' | 'opportunity' | 'market' | 'splurge' | 'bill' | 'giving' | 'baby' | 'redundancy' | 'company'
  | 'venture' | 'visit' | 'dream' | 'setback'
  | 'deal' // a big one, in The Good Life. Its card is a property or a business
export type CardKind =
  | 'property' | 'business' | 'shares' | 'market' | 'splurge' | 'bill' | 'giving' | 'baby' | 'redundancy'
  | 'company' | 'payday' | 'venture' | 'visit' | 'dream' | 'approach' | 'residency' | 'meeting' | 'publicity' | 'letter' | 'problem' | 'craze'
  | 'tax' // a letter from the Ministry of Brown Envelopes, or somebody with an idea about tax
  | 'hobby' // somebody asks them along to something
  | 'favour' // something their dream asks
  | 'row' // a contract with another country, or the trouble that came of it
  | 'repair' | 'casino' | 'car' | 'last' // the last is what becomes of what a player built
  | 'backing' // which quarter everybody's last money stands behind. It waits for everybody at once
  | 'caller' // somebody who says that an honour can be bought
  | 'sealed' // all that the others get of a card which is between its player and whoever it came from

export type PlaceCategory = 'restaurant' | 'hotel' | 'bar' | 'club' | 'harbour' | 'airfield' | 'store' | 'landmark'

export const PIECES = [
  'roadster', 'camper', 'scooter', 'vintage-racer', 'golf-buggy', 'austere-merton', 'ferocci', 'voltaire', // on the road
  'yacht', 'sailing-boat', 'speedboat', 'seaplane', 'swan-pedalo', 'windhover', // on the water
  'jet', 'helicopter', 'balloon', 'paper-plane', // in the air
  'greyhound', 'horse', 'flamingo', 'suitcase', 'top-hat', 'piano', // characters and keepsakes
] as const
export type PieceId = (typeof PIECES)[number]

export const COLOURS = ['#F4E9EF', '#9DB8AE', '#E58E9A', '#7FA3C7', '#D9B36C', '#B79AE0', '#C9704F', '#5FA7A0'] as const

export const DREAM_IDS = [
  'vegas-modest', 'starbonne', 'aqualot', 'invisible-house', 'equestrian-estate', 'finca-cortesin', 'grandvenor-house',
  'queensdown-house', 'young-founders', 'race-crew', 'film-festival', 'lake-cabin', 'namesake-park', 'town-hall', 'raise-the-roof',
  'alpine-winter', 'top-table', 'fund-the-cure', 'seven-wonders', 'ocean-watch', 'year-of-jets',
  'fairway-tour', 'childrens-library', 'island-escape', 'founders-abroad', 'mediterranean-summer', 'city-farm',
  'photo-safari', 'ancient-forest', 'stadium-box', 'ancient-cities',
] as const
export type DreamId = (typeof DREAM_IDS)[number]

export interface Place {
  id: string
  name: string
  category: PlaceCategory
  lat: number
  lng: number
  michelin?: number
  note?: string
}

export interface Dream {
  id: DreamId
  name: string
  location: string
  blurb: string
  /** A loose worth picked for the game, to own or, if `yearly`, for each year. For show: `price` is what wins. */
  value: number
  yearly?: boolean
  price: number
  stamps: number
  lat: number
  lng: number
  /** Today's price, while it is lower and somebody could still buy it. */
  now?: number
  /** A day in the life that goes with it. Missing, like the next, from an older server. */
  day?: string
  /** What it does for whoever has it. */
  brings?: string
}

/** What a dream does for whoever has it. None of it counts as something they own. */
export interface DreamLife {
  paydays: number // since they bought it
  pays?: number // at each payday for now, or below zero what it costs. Part of their finances, and never of outerIncome
  paysFor?: string
  money?: number // so far: brought in, or not spent
  points?: number // so far, on their reputation
  news?: string // until they next roll
  did: { turn: number; text: string; money?: number; points?: number }[] // the last few things, newest last
  soon: DreamSoon[] // first whatever waits until it is needed, then the soonest
}

export interface DreamSoon {
  in?: number // paydays away. Without it, it waits until it is needed
  left?: number // how often, where that is counted
  text: string
}

export interface Space {
  kind: SpaceKind
  label: string
  place?: Place
  dreamId?: DreamId
  price?: number // venture price or visit cost
  income?: number // venture monthly income
  ownerId?: string
}

export interface Loan {
  id: string // 'home' | 'car' | 'student' | 'card' | 'bank' | 'dear', which is One Question Loans
  name: string
  balance: number
  payment: number
}

/** One Question Loans, which lends whatever the bank will not. What is owed to it is among the player's loans, as 'dear'. */
export interface Dear {
  limit: number // the most it lends this player in all, or 0 in The Good Life
  room: number // the most it would lend them now
  price: number // a month for each 1,000. It never moves
  now?: DearLoan
  past: DearLoan[] // newest last, capped at 4
}

/** What a loan has cost and what came of it. What it bought is followed after it is cleared, until the player leaves The Grind. */
export interface DearLoan {
  id: string
  turn: number // when it was taken out or, once it is over, when it ended
  lent: number
  cost: number // paid for it so far, besides the loan itself
  paydays: number // on which that was paid
  bank?: number // lent by the bank for the same thing
  bankCost?: number // paid for that, until this loan has ended and the thing has gone
  bought: string[] // from the cards it was taken out for: properties, businesses and shares
  brought: number // paid by those so far and, for any sold or lost, what that made or cost
  lost?: number // the part of that put into whatever went in a fresh start
  sold?: boolean // none of those is left: sold, closed down or gone in a fresh start
  ended?: 'repaid' | 'left' | 'freshStart' // 'left' is out of the first payday in The Good Life
}

export interface Holding {
  id: string
  kind: 'property' | 'business' | 'shares' | 'hotel'
  class: string // market cards match on this; for shares, the symbol
  name: string
  price: number // purchase price (per share for shares)
  quarter?: QuarterId // where it stands, in The Good Life. Shares stand nowhere
  arrived?: number // what it paid as it came out of The Grind, which does not count in its quarter. See countsThere
  paid?: number // for shares brought from The Grind: what they cost in all, since their price is now that of the day they came
  mortgage: number
  cashflow: number // monthly, total for the holding
  qty: number // 1 unless shares
  /** For a business: 0 or missing is a start-up, 1 growing, 2 listed. */
  stage?: number
  /** What similar ones sell for, which buyers base their offers on. Today's share price for a listed company and, in The Good Life, for any shares; missing for other shares in The Grind. */
  worth?: number
  /**
   * Where it stands on its owner's street, from 0. It never changes, so nothing moves when a neighbour goes. Shares have no
   * building and hotels stand on their space, so neither has a plot.
   */
  plot?: number
  /** Of a hotel: the place, and its space on the outer ring. */
  placeId?: string
  space?: number
  level?: 1 | 2 // done up, extended; missing as found
  runDown?: boolean
  snag?: string // what turned out to be wrong with it, until it is mended
  works?: Works
  garden?: string[] // ornaments given to its owner, by id
  tied?: boolean // they began with it, and may not sell it yet
  quick?: number // what a quick sale would bring in now
  /** To do it up or make it grow, properly first, while its owner may. */
  ways?: Way[]
  /** In The Good Life: what it counts as having cost, for the tax on a gain, and what of that tax a quick sale would bring. `quick` is after it. */
  base?: number
  quickTax?: number
  /** For an owner who lives abroad: what they would owe on a quick sale by coming home too soon, or that it was bought since they left and so is never taxed. */
  quickAway?: number
  since?: boolean
}

/** Under way on something a player owns. */
export interface Works {
  level: number // what it will be once they are done
  cheap?: boolean
  started: number // the turn
  left: number // paydays to go
  cost?: number // still needed to finish, once they have stopped
  stopped?: boolean
  adds?: number // to each payday, once it is done
}

/** One way of doing something up or making a business grow. The server picks who it harms: nobody can aim. */
export interface Way {
  cost: number
  adds: number // to each payday
  risk: number // percent chance of overrunning
  harms?: { playerId: string; holdingId: string; what: string }
}

/** A home or property that could carry a bigger mortgage, with up to two amounts on offer, smallest first, or the reason there are none. */
export interface Remortgage {
  id: string // 'home', or that of the holding
  name: string
  worth: number // a property is worth what the buyer in front of its owner is offering, if there is one
  owed: number
  limit: number // the most the bank lends, as a percentage of what it is worth
  quotes: RemortgageQuote[]
  why?: string
}

export interface RemortgageQuote {
  amount: number // added to the mortgage
  fee: number
  cash: number // what arrives, after the fee
  monthly: number // more to pay each month; on a property, that much less passive income
  owed: number // the mortgage afterwards
}

export interface Stamp { name: string; placeId?: string; category?: PlaceCategory }

export interface Finances {
  passive: number
  income: number // salary + passive
  expenses: number // tax + living + children + loan payments
  cashflow: number
  /** Put away each payday, and already taken off cashflow. */
  pension?: number
}

/** A pot locked away until its owner leaves The Grind. From then on it pays them every payday. */
export interface Pension {
  rate: number // percent of salary
  pot: number
  own: number // paid in so far, by the player and by the employer; the rest of the pot is growth
  employer: number
  years: number // paydays so far; each counts as a year for the pot
  growth: number // percent, in the latest year
  news?: string
  // In The Good Life: what it pays each payday, and what the same years would have paid with an earlier or a later start.
  paid?: number
  waited?: number // paydays that went by before the first contribution
  sooner?: number
  soonerCost?: number
  later?: number
}

export interface CashMove {
  change: number
  why: string
  toward?: 'cover' | 'loan' // found only to meet the change after it
}

export type MissedWhy = 'redundancy' | 'freshStart'

/** What happened while a player was away. It stays until they next roll. */
export interface Missed {
  turns: number // rolls made for them
  offers: string[] // passed on for them, by title: the first few
  more?: number // offers passed on for them besides those
  before: number // their cash when they left
  after: number // and when they came back
  settled?: string[] // who took them to court, in cases that were settled for them
  tax?: number // sent to the Ministry of Brown Envelopes for them
  vat?: boolean // registered for them
}

/** A player of a game. Of anybody else the server sends only what is in `Seen`, and the page has nothing in place of the rest: see `net/own.ts`. */
export interface Player {
  id: string
  name: string
  colour: string // one of COLOURS, unique in the room
  piece: PieceId
  bot: boolean
  connected: boolean
  asleep?: boolean // they have gone to bed: they are played for, and keep their place
  still?: boolean // they are here but have not moved for two turns, so they are played for until they press something
  playedFor?: boolean // of somebody else: moves have been made for them while they were away. What those were is in their own `missed`
  /** Where what they own is built, 0 to 5. Dealt in turn order as the game starts, and kept when others leave. Missing in the lobby. */
  street?: number
  /** To start, in the lobby. Missing for somebody still choosing, and in a game. Bots always are. */
  ready?: boolean
  dreamId: DreamId
  profession: string
  ring: Ring
  pos: number
  cash: number
  /** Why it changed, newest last, capped at 8. */
  cashMoves?: CashMove[]
  salary: number
  tax: number
  living: number
  perChild: number
  children: number
  /** What the home they live in is worth, if they own one. */
  home?: number
  loans: Loan[]
  holdings: Holding[]
  stamps: Stamp[]
  skipTurns: number
  rolled?: number // the last turn on which they rolled for themselves, so had read what was new
  skipWhy?: MissedWhy // while there are turns to miss
  haggled?: boolean // they have made a seller an offer in this game
  boostTurns: number
  /** Gifts people have yet to remember. Each halves one answer that loses 4 or more, once this player has their dream. */
  goodwill?: number
  outerIncome: number // each payday in The Good Life: what everything they own pays, and their pension
  escapedTurn: number // the turn on which they reached The Good Life, 0 before then
  finances: Finances
  insurance?: Insurance
  /** What their mortgage and bank loan are priced at, in tenths of a percent. The bank's own rate unless they fixed. */
  rate?: number
  fixed?: boolean
  /** What their choice was worth when fixed deals last ended, if they owed anything. */
  lastDeal?: DealResult
  credit?: Credit
  /** What the bank would lend against their home and properties today. Missing if they have neither, or are in The Good Life. */
  remortgages?: Remortgage[]
  /** Missing from an older server, and in The Good Life for anybody who never used it. */
  dear?: Dear
  pension?: Pension
  /** The hotel they are living in, and the last one they left. */
  residency?: Residency
  pastStay?: Residency
  /** Whoever they are seeing or have married. */
  partner?: Partner
  /** The public figure they would make, as they have played so far. */
  style?: StyleId
  /** What people make of them, from the day they arrive in The Good Life. It does not say whether they have their dream: see `hasDream`. */
  fame?: Fame
  dreamTurn?: number // when they bought their dream
  comebacks?: Comeback[] // from their real losses, open or made
  /** Who is counting on them, and why. Empty in the lobby, and until there is somebody. */
  relying?: Relying[]
  next?: Next
  /** Their fifteen minutes of fame, from the first card on. At most one player in a game has this. */
  /** With another country, until what came of it is known. Part of nothing else they own or earn. */
  contract?: Contract
  /** What the trouble that came of one still costs them. */
  rowBill?: RowBill
  craze?: Craze
  /** A knighthood that they have accepted. Their name has the title in it already, if they use one. */
  honour?: { title?: 'Sir' | 'Dame'; turn: number }
  missed?: Missed
  // In The Good Life
  scale?: number // the highest payday they have had out here, which prices go by
  owing?: number // to come out of their next payday
  cover?: boolean // paid up, and halves the next overrun or award
  reserved?: number // put down on their dream, and part of its price
  builder?: boolean // their next works cannot overrun
  standing?: Standing
  grounds?: Ground[] // for a lawsuit, oldest first
  gifts?: Gift[] // sent to them, oldest first
  giving?: GiftOffer[] // what they may send today, and to whom
  /** What came with them, on the turn they arrive. */
  carried?: { paid: number; cleared: number; loans: string[]; tax?: number /* settled on the way in */; car?: string /* how the story of one that ticked ended */; vat?: string /* how it ended for somebody who had not registered */ }
  /** What their next part of a landmark would take today. `from` is the first round in which they may buy again, while they have to wait. */
  building?: { cost: number; bought: number; most: number; from?: number }
  lastChoice?: LastChoice
  resting?: boolean // while the table plays on, somebody who did not say yes to that. They are played for
  /** In The Grind, once there is something to say about it. */
  car?: { ticking?: boolean; lesson?: string }
  hobby?: Hobby
  hobbyNews?: string // the latest of its story, until they next roll
  dreamLife?: DreamLife // from the day they buy their dream
  learnt?: Learnt[] // from hobbies, to be used once
  /** In The Grind, from the first income that nobody has taxed. */
  ministry?: Ministry
  /** In The Grind, while they own a business that trades. */
  vat?: VAT
  /** In The Good Life. */
  taxes?: Taxes
}

/** What everybody at the table is sent of a player. It mirrors `Seen` on the server, a list of what is allowed. */
export type Seen = Pick<Player,
  | 'id' | 'name' | 'colour' | 'piece' | 'bot' | 'connected' | 'asleep' | 'still' | 'playedFor' | 'street' | 'ready' | 'resting' | 'honour' | 'dreamId' | 'dreamTurn' | 'reserved' | 'ring' | 'pos' | 'stamps'
  | 'skipTurns' | 'skipWhy' | 'boostTurns' | 'escapedTurn' | 'cash' | 'outerIncome' | 'comebacks' | 'children'> & {
  finances: Pick<Finances, 'passive' | 'expenses' | 'cashflow'>
  /** What stands on the board, and so no shares. `runDown` is also set for one with a snag. */
  holdings: (Pick<Holding, 'id' | 'kind' | 'class' | 'name' | 'cashflow' | 'quarter' | 'stage' | 'plot' | 'placeId' | 'space' | 'level' | 'runDown' | 'garden'> & { works?: Pick<Works, 'level' | 'cheap' | 'stopped'> })[]
  fame?: Pick<Fame, 'reputation' | 'style' | 'name' | 'why'>
  standing?: Pick<Standing, 'name'>
  craze?: Omit<Craze, 'mark'>
  gifts?: Omit<Gift, 'note'>[]
  car?: { lesson?: string }
}

/** The state as it travels. Of a card with `from`, whoever it did not come to gets no more than that it came. */
export type SharedState = Omit<GameState, 'players'> & { players: Seen[] }

/** What travels beside it for one player: what only they may see, themselves in full, and whatever the table gets less of. */
export type OwnPart = Mine & {
  player?: Player
  card?: Card // theirs, of which the others get only what it is and what came of it
  roll?: Roll // theirs, if it had them borrow or make a fresh start
  log?: LogEntry[] // their own lines that the others read otherwise, or not at all
  suits?: Suit[] // against them, where cover of theirs takes something off
  ready?: string // why the event in the world cost them half
}

/** What a player does for its own sake. Given up with `giveUp`. */
export interface Hobby {
  id: string
  name: string
  monthly: number // part of their expenses, but nothing in The Good Life
  saves?: number // taken off their expenses
  brings?: number // each payday. It does not count towards leaving The Grind
  sells?: number // what giving it up brings in, besides the kit
  kit?: number // what they paid for it
  spent: number
  paydays: number
  missed?: number // for want of money
  done?: boolean
  gives: string
}

/** Something a hobby left a player with. */
export interface Learnt { kind: 'friends' | 'eye' | 'meeting' | 'pot' | 'wings'; text: string }

/** Somebody asks them along. The answers are to join, to join and buy everything, or not to. */
export interface HobbyCard extends Mending {
  id: string
  join: number
  monthly: number
  all: number // joining, and the five paydays it takes
  kit: number
  gives: string
}

/** Who buys from a business. The last buy what is taxed at a zero rate. */
export type Customers = 'public' | 'business' | 'zero'

/** What a player's businesses take in together, which decides whether they have to register for VAT, and where they stand with it. */
export interface VAT {
  turnover: number // a year, of all of them
  line: number // past which they have to register
  trades: Trade[] // one for each business
  registered?: boolean
  small?: number // paydays in which nothing they own grows, by choice
  split?: boolean // in two, on paper
  late?: LateVAT
  inTill?: number // each payday, VAT that nobody has sent on. It is in no figure in Finances
  news?: TaxNews // until they next roll
}

/** One business. On a card, it is what saying yes would bring. */
export interface Trade {
  holdingId?: string
  turnover: number // a year
  customers: Customers
  total?: number // with everything else they trade in
  takes?: number // each month, from somebody registered. From anybody in the drawer or split, what would not count as theirs
}

/** Owed by somebody who should have registered by now. Put right with `registerVat`, before any roll. */
export interface LateVAT {
  owed: number
  penalty: number // if they say so before the Ministry asks
  monthly: number // each payday, if it were all paid over time
  next: number // what the next payday would add
  left: number // paydays until the Ministry asks
}

/** What the Ministry of Brown Envelopes has on somebody in The Good Life. Their paydays come after tax, and this is the rest. */
export interface Taxes {
  free: number // of what they gain by selling this year, not taxed
  losses?: number // from earlier sales, to set against later gains
  rate: number // percent, on the rest
  lower?: number // gains on long owned businesses still to be taxed at `lowerRate`, once they have claimed that
  lowerRate: number
  saves?: number // on each payday for now, by ordinary planning. It is part of their finances
  news?: TaxNews // a letter that wants nothing today, until they next roll
  abroad?: Abroad
}

/** Living somewhere else, for somebody who has moved there. */
export interface Abroad {
  place: string
  costs: number // each payday. This and `brings` are part of their finances
  brings: number // each payday, by less tax on businesses and shares
  days: number // spent in Britain this year
  limit: number // one more than this, and they count as living there
  left: number // paydays until they may come home owing nothing
  due: number // what they would owe if they came home today
  year: number // paydays until the days start again from none
  thisYear?: number // tax not paid on what they sold this year, which is owed after too many days, however long they have been away
  suite?: number // days that each payday uses, while they live in a hotel in Britain
}

/** What selling something comes to, for its owner to see before they choose. */
export interface SaleTax {
  gain: number // over what it counts as having cost. Below zero, a loss
  free: number // of that, not taxed: this year's allowance, and earlier losses
  tax: number
  net: number // what is left for them
  away?: number // for somebody who lives abroad, what the tax would have been, and will be if they come home too soon
  never?: boolean // they bought it since they moved abroad, so it is not taxed whatever they do
}

/** A letter that wants nothing today, until its reader next rolls. */
export interface TaxNews {
  title: string
  body: string
  stamp?: LetterStamp
  figures?: Figures // those its words mention
}

export type LetterStamp = 'paid' | 'late'

/** The sums in a letter. One that is nothing is left out. */
export interface Figures {
  tax?: number
  vat?: number
  fines?: number
  interest?: number
  penalty?: number
  total?: number // where there is more than one
}

/** Every letter from the Ministry that a player has kept, newest first. Only they are sent it, when they ask with `letters`. */
export interface Letters {
  letters: Letter[]
  older?: number // that were not kept
}

/** One of them. Its stamp says how it was answered, and stays as it was: what came of it later is in later letters. */
export interface Letter {
  no: number // in the order they came, from 1
  round: number
  title: string
  body: string
  stamp?: LetterStamp
  return?: TaxReturn
  figures?: Figures
  cost?: number // what it took
  gain?: number // or brought
  false?: boolean // only once that has come out
}

/** What a player and the Ministry of Brown Envelopes have between them. Tax on wages is `tax`, and never comes into this. */
export interface Ministry {
  untaxed: number // what their properties and businesses have paid since the last return
  free: number // how much of that nobody taxes
  rate: number // percent, on the rest
  toCome: number
  pot: number // set aside for it, and no part of cash
  saving: boolean // whether each payday adds to that
  dueIn: number // paydays until the next return
  due?: number // tax on a return that is asked for once the card on the table is done
  news?: TaxNews // a letter that wants nothing today, until they next roll
  late?: LateReturn
}

/** A return that was put off. It can be sent before any roll, and costs more at every payday. */
export interface LateReturn {
  tax: number
  fines: number
  interest: number
  monthly: number // each payday, if it were paid in instalments
  next: number // what the next payday would add
  left: number // paydays until the Ministry collects it
}

/** What a tax return comes to. The answers are in the `tax` of the same card. */
export interface TaxReturn {
  untaxed: number
  free: number
  rate: number
  tax: number
  pot: number // set aside, and used first
  monthly: number // each payday, if they asked for time
  fine: number // at once, for putting it off
}

/** What becomes of what somebody built: it is kept running, handed on or given away. */
export type LastChoice = 'running' | 'handed' | 'given'

export interface CashReason { change: number; why: string }

/** What only this player may see. It comes beside the state, never in it. */
export interface Mine {
  evidence?: Record<string, string> // what they kept, by the id of the grounds or the case
  hidden?: Hidden // what they have not told the Ministry
  secrets?: Secret[] // everything of theirs that may come out as the game ends
  arrival?: string // on arriving in The Good Life, what they brought that nobody else knows about
  sleeping?: Sleeping // a month they could not pay for, and what they did about it
  letters?: number // goes up whenever their letters from the Ministry change. The letters are sent when asked for
  /** Their last money: what it comes to, what it counts as beside what their things pay and, once they have chosen, the quarter it stands behind. */
  backing?: { amount: number; strength: number; quarter?: QuarterId }
  reasons?: CashReason[] // why their cash changed while they were away, biggest first, once they are back. At most 3
  chose?: Choosing // how well they chose, once the result is fixed. Nothing hints at it before. An example is in choosing.example.ts
  honours?: HonourNews
  dinner?: DinnerNews
}

/** An invitation to a table in the sky, which the others hear of only if it is accepted. */
export interface DinnerNews {
  invitation?: DinnerInvitation // until it is answered with `answerInvitation`, or lapses
  table?: DinnerTable // from then until `answerDinner`, or until it lapses
  reply?: DinnerReply // what came of either, until their next turn begins
}

export interface DinnerInvitation {
  id: string // the same for the table that follows
  title: string
  body: string
  answers: string[] // accept, decline
}

export interface DinnerTable {
  id: string
  title: string
  body: string
  seats: DinnerSeat[] // always three
}

export interface DinnerSeat {
  label: string
  cost?: number // what it takes for certain
}

export interface DinnerReply {
  id: string
  kind: 'declined' | 'lapsed' | 'missed' | 'dined' // the invitation ran out, or they went and took no seat
  text: string
  cash?: number // below zero for what they paid
  name?: number // what it did to their reputation
}

/** What has passed between a player and the Cabinet Office, which the table hears of only if they accept. */
export interface HonourNews {
  letter?: { title: string; body: string; answers: string[] } // until it is answered with `answerHonour`: as Sir, as Dame, without a title, or no
  near?: string // a hint that one may come
  reply?: string // what came of their answer, until their next turn
}

/** How well somebody chose in one game, apart from how lucky they were. It never touches the points. */
export interface Choosing {
  id: string // random, for this player in this game, so that no page keeps it twice
  score?: number // 0 to 100, or nothing with too few choices to go by
  judged: number // choices that counted
  enough: number // how many it takes for a score
  kinds: ChoiceKind[] // only those with something in them
  best: Choice[] // at most three of each, best or worst first
  worst: Choice[]
  clues?: { spotted: number; of: number } // cards whose words gave them away, which are no part of the score
  luck?: string // a sentence, once there is a score
}

export type ChoiceKindId = 'deal' | 'haggle' | 'stranger' | 'repair' | 'letter' | 'return'

/** One kind of choice, added up. The score is 100 less the percentage of the stake that was lost, so that games can be added together. */
export interface ChoiceKind {
  kind: ChoiceKindId
  judged: number
  stake: number // in hundredths of a payday
  lost: number // of that
}

/** One choice, for the lists. It never says what the best one was. */
export interface Choice {
  kind: ChoiceKindId
  round: number
  title: string // of the card
  chose: string // what they did, in words
  mark: 'good' | 'poor'
  paid: boolean // whether it went well
  words: string // what to say about it
}

/** Something that may cost its owner points once the game is over. Whether it will is never said. */
export interface Secret {
  kind: 'tax' | 'scheme' | 'answer' // not declared, an arrangement they joined, or something they said in public
  title: string // of the card it came from
}

/** The table sees none of this. Going home is the action `goHome`. */
export interface Sleeping {
  question?: HomeQuestion // in place of the card on the table, and answered with `answer`
  inCar?: boolean
  home: number // what it costs each month
  costs: number // what living in the car costs
  goHome: number // what going back would cost today
  paydays: number
  left: number // paydays until it is over
  saved: number
  cost: number // of what went wrong
  help?: number // paydays to come at half
  news?: string // until they next roll
}

export interface HomeQuestion extends Mending { title: string; body: string }

/** What a player has not declared, and what owning up would cost today. */
export interface Hidden {
  things: string[] // the cards it came from
  tax: number
  interest: number
  penalty: number
  total: number
  later: number // what it would come to if the Ministry found it now
  asking?: boolean // it has written, and finds it at their next payday
  named?: boolean // it is so much that being found would be made public
  points?: number // off their reputation for telling it today
  laterPoints: number // and for being found
}

export type NameId = 'doubted' | 'known' | 'trusted'

/** What a player's name does for them, and against them. */
export interface Standing { name: NameId; lines: string[] }

export type GroundKind = 'works' | 'staff' | 'stay' | 'unpaid'

/** Something another player did that this one could take to court. What they kept as evidence is in `Mine`, under the same id. */
export interface Ground {
  id: string
  kind: GroundKind
  byId: string
  what: string
  harm: number // what it lost them
  left: number // turns of theirs to decide in
  seen: string // the fact that everybody knows
  fee: number
  win: number // what winning would bring them, with the fee back
  lose: number // what losing would cost them besides the fee
  waits?: boolean // nothing can be done about it today, and its clock has stopped
}

/** A case in court. What either side kept is in their own `Mine` until it is heard. */
export interface Suit {
  id: string // that of the grounds it came from
  kind: GroundKind
  fromId: string
  toId: string
  what: string
  harm: number
  fee: number
  seen: string
  settle: number // what each answer costs
  sorry: number
  costs: number
  lose: number // what losing would cost whoever was sued besides those costs, after any cover
  phase: 'served' | 'fighting' | 'over'
  outcome?: {
    result: 'settled' | 'sorry' | 'won' | 'lost' // by whoever sued
    chance?: number // percent that they would win, if it was heard
    paid: number // to whoever sued; below zero, to the other side
    facts: { keptBy: 'everybody' | 'from' | 'to'; text: string; helps: 'from' | 'to' }[]
    changes: { playerId: string; change: number }[] // to their names
    line: string
  }
}

export type GiftKind = 'weekend' | 'builder' | 'garden' | 'seat'

/** From one player to another. It is never money. */
export interface Gift {
  id: string
  fromId: string
  kind: GiftKind
  note: string
  place?: Place // for a weekend
  ornament?: string // for the garden, by id
  answered?: 'kept' | 'returned'
}

/** Something a player may send to another today. A weekend may be at any place they have been to and the other has not. */
export interface GiftOffer { toId: string; kind: GiftKind; cost: number }

export type GroupId = 'tenants' | 'staff' | 'savers' | 'money' | 'guests' | 'family' | 'town'

/** A group of people who count on a player because of something they did. */
export interface Relying {
  group: GroupId
  name: string
  size: number // 0 to 3. Putting a problem right takes two paydays at 1, three and a half at 2 and five at 3
  why: string // fits after "because"
  eased?: string // the same, for what made it a size smaller
  advice?: string // otherwise, a sentence on what still would, or would have
  left?: boolean // they left a letter that was true
  settled?: boolean
}

/** Who is first in line. `in` is how many landings away their problem is, or 0 for somebody who has no dream yet. */
export interface Next {
  group: GroupId | 'world'
  name: string
  size: number
  in: number
  cost?: number // to put it all right, as things stand; missing in The Grind
}

export type CrazeMinutes = 15 | 30 | 60 | 120 // 120 is for good

/** What somebody is briefly famous for, how long it has lasted and how it ended. */
export interface Craze {
  name: string
  caption: string // goes from the person to the thing as the time doubles
  minutes: CrazeMinutes
  left: number // turns still to use, 3 to 0
  spoiled?: boolean // they signed a bad offer, and a last card follows
  ended?: 'home' | 'faded' | 'kept' | 'sold' | 'given' | 'righted' | 'silent'
  mark?: number // off their reputation from the day they arrive in The Good Life, after saying nothing
  past: { title: string; chose: string; doubled: boolean }[] // one for each turn used, oldest first
}

export type StyleId = 'showman' | 'perfectionist' | 'recluse' | 'provocateur' | 'builder'

/** What a partner is really like stays with the server until the wedding. */
export interface Partner {
  name: string
  job: string
  status: 'seeing' | 'married'
  since: number
  clues: string[] // what the player has noticed, oldest first
  wedding: number // what getting married would cost today
  /** Once married: what they turned out to be like, and what they add to monthly expenses. Below zero, it saves. */
  truths?: string[]
  monthly?: number
}

export interface Fame {
  reputation: number // 0 to 100
  style: StyleId
  name: string
  about: string
  why: string
  since: number
  /** Since their last turn. `about` is the card something was kept back on, and `last` is set if it came out as the game ended. */
  news?: { text: string; change: number; about?: string }
  past: { turn: number; title: string; change: number; lesson: string }[] // newest last, capped at 6
}

/** How an answer went down. */
export interface Outcome {
  chosen: number // -1 for saying nothing
  change: number
  reputation: number
  text: string
  style?: string // how it sounded coming from this kind of public figure
  notes: string[]
  lesson: string // empty on a letter
  /** On a letter or a problem: what the answer cost, and why it came or what it was. A letter never moves a reputation. */
  paid?: number
  because?: string
}

/** What a fixed rate saved over the last deals, or would have saved someone who did not take one. Below zero, it cost. */
export interface DealResult { fixed: boolean; rate: number; saved: number; paydays: number }

/** The central bank and the fixed deals on offer. Rates are in tenths of a percent, so 45 is 4.5%. */
export interface Rates {
  base: number
  fix: number // what a fixed deal costs, or cost when they were last on offer; 0 before the first
  offer: boolean // fixed deals are open now
  decisionIn: number // rounds of the table
  dealsIn: number // rounds until fixed deals end and new ones open
  forecast: Forecast | null
  last: { id: string; from: number; to: number; title: string; body: string } | null
}

/** The only clue to which way the rate will go. */
export interface Forecast {
  title: string
  body: string
  prices: number // percent up over a year
  jobs: number // percent change in jobs on offer
  tone: -1 | 1 // how the governor sounds: relaxed, tough
}

/** What the bank makes of a player. The score sets what their bank loan costs. */
export interface Credit {
  score: number
  saved: number // against a middling score, on every payday so far; negative is what it has cost
  proven: boolean // has met a payday while owing the bank, which One Question Loans is not; until then the score cannot rise above Fair
  cooling: number // own turns until another loan would no longer look worrying
  marks: { turn: number; change: number; why: string }[] // why the score moved, newest last, capped at 6
}

/** What something brings in and takes out each month or, in The Good Life, each payday. */
export interface Month { in: MonthPart[]; out: MonthPart[] }
export interface MonthPart { name: string; amount: number }

export interface Card {
  id: string
  kind: CardKind
  title: string
  body: string
  place?: Place
  cost?: number // price of saying yes, or compulsory amount already taken
  // deals
  class?: string
  price?: number
  mortgage?: number
  cashflow?: number // monthly; per share for shares
  /** What `cashflow` is made of, for a property, a business or a stake in a hotel to buy. The parts always come to it. VAT, for somebody registered, comes off as well: see `trade`. */
  month?: Month
  low?: number // usual share price range
  high?: number
  mult?: number // market offer, percent of purchase price
  ownerId?: string
  taken?: boolean // the current player has already bought / gone / given
  /** Company cards: the business, what happens to it, the stage that leaves it at, and any cash it brings in. */
  about?: string
  holdingId?: string
  effect?: 'grow' | 'float' | 'windfall' | 'cost' | 'shrink' | 'close'
  stage?: number
  gain?: number
  /** What similar ones sell for, which buyers base their offers on. Missing for shares. */
  worth?: number
  /** How much of a compulsory cost insurance paid. */
  covered?: number
  /** What a cause would get, where the cost is after tax relief. */
  gift?: number
  /** Properties and businesses: a clue to the seller, the prices a player may offer once, and how that went. */
  seller?: string
  offers?: number[]
  haggle?: Haggle
  /** The least the seller would have taken. Sent only once the deal is bought or lost. */
  floor?: number
  /** An offer from a stranger, which may be genuine or a scam. */
  approach?: Approach
  /** An offer to live in a hotel. The first month is the card's cost. */
  residency?: Residency
  /** Somebody new. */
  partner?: Partner
  /** A brush with the public. How it went is sent only once the player has answered. */
  publicity?: { answers: string[]; costs?: number[]; problem?: Problem; outcome?: Outcome; struck?: number /* a wrong answer, crossed out by their dream. It cannot be given */; absent?: number /* the answer that nobody is in, from the same */ }
  /** Whose problem would grow if the player said yes to this property, business or stake. */
  lifts?: { name: string; size: number }
  /** A turn of fame. How it went is sent only once the player has answered, with `answer`. A `done` before then stops there. */
  craze?: CrazeCard
  /** What a legacy took off this bill, which the cost already leaves out, or off a letter that was put right. */
  saved?: number
  /** The figures are only the seller's word. */
  sayso?: boolean
  /** On a big deal: the quarter it would stand in, and the next one round. `buy` says which with its option. */
  quarters?: QuarterId[]
  /** What was wrong with it. Sent only once it is bought. */
  snag?: string
  /** On a dream too dear today: what `buy` puts down on it. That sets the player's `reserved`, and does not make it `taken`. */
  reserve?: number
  /** What `holdingId` names needs mending. Answered with `answer`. */
  repair?: Mending
  /** For a business that could grow. */
  ways?: Way[]
  casino?: CasinoCard
  car?: Mending
  hobby?: HobbyCard
  /** Something their dream asks, answered with `answer`. */
  favour?: Mending
  /** A contract abroad, or a notice about one. Answered with `answer`, with its `rowId` as `ref`. */
  row?: RowCard
  /** What their dream has done about this card. */
  help?: string
  from?: 'ministry' // a letter with its seal. Whether it is a real one is for its reader to judge. An adviser has none
  stamp?: LetterStamp // on such a letter
  aside?: string // what somebody else has to say about it
  tax?: Mending // a letter about tax that wants an answer
  return?: TaxReturn // the figures, where that is a return
  vat?: 'early' | 'near' | 'due' | 'squeeze' // what it asks about VAT, the last of them in The Good Life
  trade?: Trade // for a business to buy, or one that could grow, in The Grind
  days?: number // for somebody who lives abroad, how many of their days in Britain saying yes would use
  sale?: SaleTax // in The Good Life, what saying yes to a buyer or a float comes to after tax
}

/** Something that needs putting right. Its words are the only clue to how deep the trouble goes. */
export interface Mending {
  answers: string[]
  costs: number[]
  notes?: string[] // what each would mean, where a price does not say it
  outcome?: { chosen: number /* -1 for not answering */; result: 'mended' | 'wasted' | 'worse' | 'sent' | 'time' | 'late' | 'kept' | 'advised' /* the last five are for tax */ | 'joined' | 'left' /* a hobby. The last is for a dream too */ | 'done' /* a dream */ | ''; text: string; paid?: number }
}

export type BetKind = 'even' | 'dozen' | 'number'

/** An evening at the tables. The odds are true, and shown before every bet. `done` walks away. */
export interface CasinoCard {
  bets: { kind: BetKind; in: number /* chances out of 37 */; pays: number /* to 1 */ }[]
  stakes: number[]
  spins: number // left this evening
  table: number // winnings left on it, which may be a stake too, and go home with the player
  most: number // the most that this evening may still win: at 0, a bet could only lose
  net: number // so far this evening; below zero, lost
  last?: { kind: BetKind; on: number /* the number, the dozen from 1 to 3, or the half: 1 for 1 to 18, 2 for 19 to 36 */; stake: number; ball: number; won: number /* with the stake; 0 if it lost */ }
  lesson?: string // on leaving
}

/** Who a letter or a problem comes from, and why. */
export interface Problem {
  group: GroupId | 'world'
  name: string
  size: number
  why: string
  helps?: number // the answer that also pays everybody without a dream
  note?: string // what to say about that
}

export interface CrazeCard {
  step: 1 | 2 | 3 | 4
  how: string // the rule or a hint; empty on the last card
  ladder: { minutes: CrazeMinutes; name: string; worth: string }[]
  answers: { label: string; detail: string; cash: number }[] // below zero, the cash is a cost
  outcome?: {
    chosen: number // -1 for not answering
    before: CrazeMinutes
    minutes: CrazeMinutes
    doubled: boolean
    spoiled?: boolean // the offer was a bad one, and signing it ended everything
    text: string
    why: string // empty after not answering
    ending?: string // the last word on something that never got past 15 minutes
  }
}

/** What somebody gave to the whole table: every bill, and the cost of putting a letter right, is halved from then on. It outlives them leaving. */
export interface Legacy {
  name: string
  line: string
  by: string
  byId: string
  colour: string
  turn: number
  worth: number // what it could have been sold for
  saved: number // so far, for everybody together
}

/** A long stay in a hotel: on offer on a card, under way, or over. The bill comes every payday, whatever the month leads to. */
export interface Residency {
  place: Place
  nightly: number
  nights: number // a month
  cost: number // a month
  fee?: number // what one useful introduction pays, in The Grind; in The Good Life it is a stamp
  longest: number // months
  months: { text: string; brought?: number; stamp?: string }[]
  spent: number
  brought: number
  ended?: 'left' | 'full' | 'broke' | 'escaped'
  turn?: number // when it ended
  lesson?: string // once it is over
}

export type ClueKey = 'contact' | 'promise' | 'deadline' | 'payment' | 'secrecy'

export interface Approach {
  pays: number // what they say you would get back
  fee: number // to have it checked first
  clues: { key: ClueKey; text: string }[]
  /** What a check turned up. It is usually right. */
  check?: { clean: boolean; title: string; body: string }
  /** What it really was, sent only once the player has decided. */
  reveal?: {
    kind: 'scam' | 'paid' | 'flop' // a flop was honest but lost money
    title: string
    body: string
    back: number // what saying yes brought back, or would have
    signs: { key: ClueKey; text: string; note: string }[]
    misled?: string // why the check was wrong, if it was
  }
}

/** A player's cover: what is on offer until they roll, what they pay for, and how earlier cover turned out. */
export interface Insurance { quote: Quote | null; policies: Policy[]; past: PastCover[] /* newest last, capped at 3 */ }

/** The claims an insurer's last customers made between them hint at whether the premium is fair. */
export interface Quote {
  plan: string
  name: string
  about: string
  print: string
  for: string // what it covers, in a word or two: "losing your job"
  premium: number // a month
  months: number
  excess: number
  limit: number // the most it pays for one claim
  loss: number // the biggest single cost it covers
  typical: number // usual payout for a claim
  claims: number
  customers: number
}

export interface Policy {
  id: string
  plan: string
  name: string
  print: string
  premium: number
  excess: number
  limit: number
  live: boolean // cover starts at the first payday
  months: number // of cover to come
  left: number // premiums still to pay
  paid: number
  claimed: number
}

/** How cover worked out, or how it would have if the player had taken it. */
export interface PastCover { id: string; name: string; for: string; taken: boolean; paid: number; claimed: number; turn: number }

/** The offer a player made: accepted, met part of the way, refused, or the deal lost to somebody else. The card holds any new price. */
export interface Haggle { asked: number; offered: number; answer: 'yes' | 'meet' | 'firm' | 'gone'; reply: string }

/** A company anyone in The Grind may back. Its reports are the only clue to how it will turn out. */
export interface Listing { id: string; name: string; about: string; price: number; reports: Report[] }

export interface Report {
  title: string
  body: string
  price: number
  sales: number // percent up or down
  runway: number // months until its cash runs out
  bosses: -1 | 0 | 1 // with their own shares: selling, neither, buying
}

/** How a company's story finished, and what that meant for everyone who had held its shares. */
export interface Ending {
  id: string
  name: string
  kind: 'boom' | 'buyout' | 'bust'
  title: string
  body: string
  price: number
  turn: number // the last one before it
  /** Shares kept to the end and what they had cost; shares sold before it, what they fetched, and how many more they would have become in The Good Life. */
  stakes: { playerId: string; kept: number; paid: number; sold: number; takings: number; extra?: number }[]
}

export interface Roll {
  seq: number
  playerId: string
  dice: number[]
  ring: Ring
  from: number
  to: number
  // what compulsory costs along the way did besides taking cash
  borrowed?: number
  freshStart?: FreshStart
}

/** What a player lost and kept when their money ran out. */
export interface FreshStart {
  sold: string[]
  cleared: number // from the bank and One Question Loans together
  dear?: number // the part of that owed to One Question Loans
  cash: number
  job?: string // the second time and later, what they begin again as
  pot?: number // what they had set aside for tax, which went too
  tax?: number // written off: what was to come, late or being paid off
}

/** Kept apart from the players, so the result survives the winner leaving. */
export interface Winner {
  name: string
  dreamId: string
  stamps: Stamp[]
  bought?: boolean // whether they had their dream
  points?: number
}

/** The last lap: this round is finished, and then everybody has one more turn, or aloneId has two. Nothing calls it off. */
export interface Closing {
  left: number // rounds, counting this one
  total?: number // rounds from start to finish, counting the one it began in
  firstId?: string // who reached the flag, even if they have since left. Empty if nobody did
  aloneId?: string // with two players, the other one, who has the last round alone
  why?: 'flag' | 'called' | 'late'
  skip?: boolean // only one person is left, who may go straight to the end
}

/** What there is to earn, in points. What a dream brings is in each player's score. */
export interface Worth {
  freedom: number
  rungs: number[] // what somebody's businesses, properties and hotels have to pay each payday
  rung: number // for each of those
  nameFrom: number // the reputation from which a name brings anything
  nameStep: number
  name: number // for each full step above that
  quarter: number // for each one somebody runs at the final count
  part: number // of a landmark
  moneyPer: number // how much of somebody's last money counts as one pound of what their things pay each payday
  honourFrom?: number // the reputation that may bring a knighthood in a game of this length. That brings no points
}

export type QuarterId = 1 | 2 | 3 | 4

/** What somebody's things in one quarter pay each payday. */
export interface Strength {
  playerId: string
  pays: number // with their money, once the quarter has been opened
  money?: number // the part of that which their last money added
}

/** A fourth of the outer ring. Whoever's things there pay the most runs it. */
export interface Quarter {
  id: QuarterId
  name: string
  runnerId?: string // missing where the first two are level, or nothing there pays
  strengths: Strength[] // strongest first, and only those above nought
}

/** A quarter as the final count opened it. */
export interface Opened {
  id: QuarterId
  wasId?: string // who ran it until then
  runnerId?: string
  strengths: Strength[]
  order: string[] // everybody after this one, best first
}

export type LandmarkId = 'ferry' | 'tram' | 'lookout' | 'workshop'

/** Something the whole table can build. It keeps the names of those who paid, since players leave. */
export interface Landmark {
  id: LandmarkId
  name: string
  does: string // for everybody, once it is finished
  parts: { playerId: string; name: string; colour: string }[]
  of: number
  open?: boolean // parts of it are for sale
  done?: number // the turn on which it was finished
}

/** One length that a table may choose, and what it comes to for as many as are sitting at it. */
export interface Course {
  length: RaceLength
  flag: number
  walks: number
  rounds: number // in the middle one of many games between bots
  minutes: number // that so many rounds take, at a guess
}

export type RaceLength = 'short' | 'normal' | 'long'

/** How long the table has chosen to play, and where the flag stands. */
export interface Race {
  length: RaceLength
  headStart: boolean // everybody begins with two things that already pay them
  flag: number // points that call the last lap, today
  planted: number // and to begin with
  walks: number // the first round in which it comes closer
  rounds?: number // that the middle one of many games takes
  round: number // from 1, or 0 in the lobby
  minutes?: number // to go, at the pace of this table, once it has played five rounds. Missing when there is nothing sensible to say
  second?: boolean // whoever has the turn is having their second of the round
  worth: Worth
  choices?: Course[] // in the lobby, what each length would mean for this table
}

/** A real loss, and whether they have come back from it. Its points are theirs once `back` is true. */
export interface Comeback {
  kind: 'business' | 'case' | 'broke'
  mark?: number // what their things have to pay again, or where their reputation was
  points: number
  back?: boolean
}

export interface Score {
  playerId: string
  name: string
  freedom: number
  dream: number
  dreamWorth?: number // what their dream brings, whether or not they have it yet
  dreamTurn?: number // when they bought it, which outlives them leaving
  reputation: number // points for a name, which a bad one takes away
  lasting?: number // for something built for everybody
  kept?: number // for what their businesses, properties and hotels pay
  comebacks?: number // from their real losses
  total: number
  style?: string
  pays?: number // what those pay each payday
  coming?: number // and what work that has been paid for will add, which the final count takes as done
  quarters?: number // for those they run, at the final count only
  inHand?: number // what those would bring today. It is never in the total
}

/** Something that happened to a player in front of everybody, worth telling once the game is over. */
export interface Moment {
  kind: 'out' | 'dream' | 'back' | 'flag' | 'climbed' | 'court' | 'deal' | 'floated' | 'payday' | 'honour'
  round: number
  amount?: number // of money or, for back and climbed, of points
  what?: string // the thing, the kind of loss, whoever lost the case, or sir or dame
  from?: number // for climbed, the place they were in
}

/** Where somebody finished. */
export interface Placing {
  playerId: string
  place: number // shared by those that nothing tells apart
  by: Source // which did most for them
  moments?: Moment[] // the best of their game, in the order they came
}

/** Where points come from, by its name in Score. */
export type Source = 'freedom' | 'dream' | 'kept' | 'lasting' | 'comebacks' | 'reputation' | 'quarters'

/** How the game ended. It is kept apart, so that playing on cannot change it. */
export interface Result {
  winnerIds: string[] // more than one if they share it
  scores: Score[]
  decided: Source | 'cash' | 'shared' | '' // the part of the score that settled it, or shared if nothing did. Empty with nobody to beat
  loose: { kind: 'suit' | 'news'; playerId: string; ref?: string; about?: string /* for news */; text: string; change?: number; points?: number /* that a secret cost */; order?: string[] /* after it, if it changed places */ }[]
  places?: Placing[] // in the order of scores
  before?: string[] // the order before any secret came out
  quarters?: Opened[] // in the order they opened, before any secret came out
  epilogues: Epilogue[] // in the order of the seats, then whoever had left
  carryOn?: Vote
  watching?: string[] // whoever is still being shown the end, which nothing new starts without
  shown?: { playerId: string; score: number }[] // scores for choosing, from whoever chose to show theirs. Nobody is told who did not
}

/** Somebody's life ten years on. */
export interface Epilogue {
  playerId: string
  name: string
  holdingId?: string // the best thing they own, for the camera
  lines: string[]
  left?: boolean // before the end
}

/** A question to everybody who is connected. */
export interface Vote { byId: string; yes: string[]; waiting: string[] }

export type HappeningKind =
  | 'arrived' | 'carried'
  | 'deal-shown' | 'deal-bought' | 'deal-snag' | 'deal-lost'
  | 'works-started' | 'works-done' | 'works-overran' | 'works-stopped' | 'run-down' | 'mended'
  | 'grown' | 'floated' | 'closed' | 'stake-bought' | 'stayed' | 'sold'
  | 'harmed' | 'suit-served' | 'suit-answered' | 'suit-heard'
  | 'gift-sent' | 'gift-opened' | 'gift-returned' | 'name-changed'
  | 'fresh-start' | 'dream-reserved' | 'dream-bought' | 'shares-ended'
  | 'casino-arrived' | 'casino-spin' | 'casino-left'
  | 'car-ticking' | 'car-died' | 'car-replaced'
  | 'came-back' | 'flag-walks' | 'last-lap' | 'last-round' | 'last-day'
  | 'tax-letter' | 'tax-named'
  | 'moved-abroad' | 'came-home'
  | 'went-out' | 'moved-in' | 'moved-out' // to, into or out of a place, and never why
  | 'quarter-taken' | 'part-bought' | 'landmark-done'
  | 'honoured' | 'honour-lost'
  | 'row-opened' | 'row-signed' | 'row-papers' | 'row-came' | 'row-passed'

/**
 * One thing for the board to show. What each kind carries is listed in backend/internal/game/happenings.go. Everything lasting is in the
 * rest of the state, so a page that missed one is not wrong, and who or what it names may have gone by now.
 */
export interface Happening {
  seq: number // always rises, through a rematch too
  kind: HappeningKind
  playerId: string
  otherId?: string
  holdingId?: string // which may have gone by now, so its plot and class come too
  plot?: number // on the street of playerId, from 0
  class?: string
  space?: number // on the outer ring
  placeId?: string // of somewhere they went, a hotel they moved in to or out of, or one they bought a stake in
  amount?: number
  level?: number
  result?: string
  ref?: string // the case, the gift, the row, the quarter or the landmark
  shot: 1 | 2 | 3 // everybody goes to look, only if the camera is free, no camera
}

export interface LogEntry { seq: number; playerId?: string; text: string; /** Only in `OwnPart`: which of their lines after `seq` it is, where the others get none. */ part?: number }

export interface GameState {
  code: string
  hostId: string
  phase: Phase
  turnId: string
  turnNo: number
  players: Player[]
  dreams: Dream[] // the whole catalogue in the lobby, then only the six on the board
  inner: Space[]
  outer: Space[]
  card: Card | null
  waiting: string[]
  lastRoll: Roll | null
  log: LogEntry[] // newest last, capped at 60
  winnerId: string
  winner: Winner | null
  deadline: number // unix ms when the server acts for whoever is holding things up; 0 = none
  companies?: Listing[] // the ones open to investors; empty in the lobby
  endings?: Ending[] // newest last, capped at 3
  rates?: Rates | null // null in the lobby
  race?: Race
  closing?: Closing | null // null until the last lap is called
  scores?: Score[] // best first, from the first turn on
  legacy?: Legacy | null // null until somebody has changed the rules
  quarters?: Quarter[] // all four, while the game is on
  landmarks?: Landmark[] // all four, in the order they come up for sale
  row?: Row | null // the contract that is open to everybody in The Good Life, or the trouble that came of it. Gone a round after it is over
  world?: World | null // null until the first round after a dream has been bought
  townSeed?: number // a whole number of 32 bits that everybody's towns are drawn from, new for each game. Missing in the lobby
  streets?: number // how many were dealt at the start, whoever has left since. Missing in the lobby
  happenings?: Happening[] // newest last, capped at 30. The store's `happened` has those that are new to this page
  suits?: Suit[] // those open, and the last few that were
  tickers?: { class: string; name: string; price: number }[] // today's prices of the companies whose shares come on cards
  house?: number // what the casino has made tonight, from everybody together
  call?: Vote // somebody has asked to call time
  callIn?: number // rounds until anybody may ask again
  result?: Result // once the game is over
  encore?: { rounds: number; postcard?: string } // while the table plays on after it
  passed?: { playerId: string; why?: MissedWhy; left: number }[] // whoever missed a turn just before this one, and how many more they will
  pause?: Pause // missing while nobody has asked for one
}

/** A pause that somebody has asked for or, once everybody who is here has agreed, one that is on. No clock runs and no move is taken during it. */
export interface Pause {
  byId: string
  agreed: string[]
  on: boolean
  until: number // unix ms when the question lapses or, once it is on, when the game carries on by itself
}

/** The one event in a game that touches everybody. */
export interface World {
  id: 'sea' | 'machines' | 'cards'
  title: string
  body: string
  phase: 'coming' | 'on' | 'over'
  left: number // rounds until it arrives, or until it ends
  dreamOff: number // percent off every dream nobody has bought, from its arrival to the end of the game
  lines: { playerId: string; cost: number; why: string; ready?: string }[] // so far, for each player it has cost anything
}

/** A contract that another country has offered everybody in The Good Life, or the trouble that came of it. */
export interface Row {
  id: string // new for each contract
  story: 'breakfast' | 'hinges' | 'permits'
  here: string // the two countries
  other: string
  phase: 'open' | 'papers' | 'over'
  title: string
  body: string // what is on offer, then the headline and, once it is over, what came of it
  left: number // rounds until the news, once the papers have spoken
  came?: boolean // whether it happened, only once that is known
  lines: { playerId: string; answer?: string; text?: string; cost: number }[] // one for everybody who signed: what they answered, what came of it for them, and what it has cost so far
}

export interface Contract {
  rowId: string
  title: string
  each: number // at each payday, until the papers speak
  base: number // their best payday on the day they signed
  had: number // paid so far
}

export interface RowBill { title: string; dues: number[] /* at the next paydays, first first */ }

/** Nothing on a notice says how likely anything is. Only its words do. */
export interface RowCard {
  rowId: string
  step: 'contract' | 'notice'
  answers: RowAnswer[]
  most?: number // that any of them could cost
  more?: string[] // why the countries ask
  outcome?: { chosen: number /* -1 for not answering */; text: string; lesson?: string }
}

/** Below nought, `now` pays them. `each` comes with every payday, and `if` is what it costs besides, if it happens. */
export interface RowAnswer { label: string; now: number; each?: number; if: number }

export type GameAction =
  | { type: 'roll'; dice: number }
  | { type: 'choose'; size: 'small' | 'big' }
  /** Accept the card: deal, splurge, visit, giving, venture, dream. On a big deal, `option` is which of its `quarters` it is to stand in. */
  | { type: 'buy'; qty?: number; option?: 0 | 1 }
  | { type: 'sell'; holdingId: string; qty?: number }
  /** The bank lends up to its limit and One Question Loans the rest. If there is a rest, `owed` is what would then be owed to it. */
  | { type: 'borrow'; amount: number; owed?: number }
  | { type: 'repay'; loanId: string; amount: number }
  | { type: 'remortgage'; holdingId: string; owed: number } // 'home' or a property, and the `owed` of one of its quotes, on your own turn
  /** On anybody's turn, but not between your own roll and the end of your turn. With the price of a share and how many you held, as you saw them. */
  | { type: 'invest' | 'divest'; companyId: string; qty: number; price: number; held: number }
  | { type: 'insure' } // take the quote on offer, on your own turn, before rolling
  | { type: 'settle'; policyId: string } // pay every premium still to come at once
  | { type: 'haggle'; amount: number } // one of the card's offers
  | { type: 'check' } // pay to have a stranger's offer or a doubtful letter looked into, or a big deal surveyed
  | { type: 'fix' } // take the fixed rate on offer, on your own turn
  | { type: 'pension'; amount: number } // percent of salary to put away each payday, on your own turn
  | { type: 'checkout' } // leave the hotel you are living in, on your own turn, before rolling
  | { type: 'giveUp' } // a hobby, on your own turn, before rolling
  | { type: 'goHome'; option: 0 | 1 } // from living in the car, before rolling: go, or ask for help
  | { type: 'fly'; option: number } // once, for somebody with wings: the visit to go to, in place of a roll
  | { type: 'marry' | 'part' } // whoever you are seeing, on your own turn, before rolling
  | { type: 'setAside'; option: 0 | 1 } // put money aside for tax each payday, off or on, on your own turn
  | { type: 'sendReturn'; option: 0 | 1 } // a late one, before rolling: pay it, or ask for time
  | { type: 'registerVat'; option: 0 | 1 } // late, before rolling: pay what is owed, or ask for time
  | { type: 'tellMinistry' } // own up to whatever is in `Mine.hidden`, on your own turn
  | { type: 'comeHome' } // from living abroad, on your own turn, before rolling
  | { type: 'answer'; option: number; ref?: string; card?: string } // one of the card's answers, counting from 0. With the id of the row, where the card has one, and of the card itself, which `useAction` adds
  | { type: 'bet'; option: number; qty: number; amount: number } // at the casino: which of the card's bets, what it is on, and the stake
  // From here to the presents, all are for your own turn, before rolling.
  | { type: 'improve'; holdingId: string; option: 0 | 1 } // properly, or for less
  | { type: 'quickSale'; holdingId: string; qty?: number }
  | { type: 'sue' | 'forgive'; ref: string } // the grounds
  | { type: 'plead'; ref: string; option: 0 | 1 | 2 } // a case: settle, say sorry or fight
  | { type: 'gift'; toId: string; option: 0 | 1 | 2 | 3; ref?: string } // a weekend at a place, a builder, an ornament for the garden, or a seat at the stadium
  | { type: 'receive'; ref: string; option: 0 | 1 } // keep a gift, or send it back
  | { type: 'buyDream' } // once it is reserved, from anywhere
  | { type: 'callTime' } // ask the table to agree on a last few rounds or, for the last person left, go straight to the end
  | { type: 'vote'; option: 0 | 1 } // yes or no to that, whoever's turn it is
  | { type: 'buildPart'; ref: LandmarkId } // pay for the next part of a landmark, in The Good Life, on your own turn, before rolling
  | { type: 'backQuarter'; option: QuarterId } // where your last money stands, while the card asks everybody. `done` is saying nothing
  | { type: 'answerInvitation'; option: number } // accept or decline what is in `Mine.dinner`, at any time until it lapses
  | { type: 'answerDinner'; option: number } // one of the three seats, the same
  | { type: 'answerHonour'; option: number } // one of the answers to the letter in `Mine.honours`, at any time until the last question
  | { type: 'lastChoice'; option: 0 | 1 | 2 } // keep it running, hand it on or give it away
  | { type: 'carryOn'; option: 0 | 1 } // yes or no, once the game is over. While the table plays on, a yes joins in
  | { type: 'watched' } // the finale, or skipped it
  | { type: 'showChoosing' } // your own score from `Mine.chose` to the table, once the game is over. It cannot be taken back
  | { type: 'stopHere' } // host, playing on: back to the result
  | { type: 'done' }

export type ClientMessage =
  | { type: 'create'; name: string }
  | { type: 'join'; code: string; name: string }
  | { type: 'rejoin'; code: string; token: string }
  | { type: 'setDream'; dreamId: DreamId }
  | { type: 'setPiece'; piece: PieceId; colour: string }
  | { type: 'setReady'; ready: boolean } // in the lobby. The host is ready by starting
  | { type: 'setLength'; length: RaceLength } // host, in the lobby. Both of these ask everybody again whether they are ready
  | { type: 'setHeadStart'; on: boolean }
  | { type: 'addBot' }
  | { type: 'removePlayer'; playerId: string } // host, in the lobby: a bot or another person
  | { type: 'start'; without?: string[] } // host. By id, whoever is not ready and is to be taken out as it starts
  | { type: 'rematch' } // host, phase 'over': back to the lobby with the same players
  | { type: 'pause' } // asks for one, or agrees to one being asked for. With nobody else connected it begins at once
  | { type: 'agreePause' } // nothing, once the question has gone
  | { type: 'resume' } // ends a pause, or says no to one being asked for
  | { type: 'here' } // somebody who is played for because they sat still has pressed something
  | { type: 'letters' } // asks for one's own letters from the Ministry, at any time
  | { type: 'goToBed' } // goes, and is played for until they come back. The server closes the socket
  | { type: 'tellUs'; question: 'knew' | 'next'; option: number } // an answer to a question after the game, counted without a name
  | { type: 'leave' }
  | GameAction

export type ServerMessage =
  | { type: 'joined'; code: string; playerId: string; token: string }
  | { type: 'state'; state: SharedState; mine?: OwnPart }
  | ({ type: 'letters' } & Letters)
  | { type: 'error'; code: 'bad_request' | 'no_room' | 'room_full' | 'started' | 'not_allowed' | 'rate_limited' | 'server_full' | 'closing'; message: string } // 'closing' refuses nothing: the server is about to stop
  | { type: 'moved'; code: string; token: string } // the table plays its next game on a newer release, where this seat is waiting. The token is empty for somebody who had no seat
