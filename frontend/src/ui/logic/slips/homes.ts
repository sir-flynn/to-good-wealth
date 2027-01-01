import { hasDream } from '../../../net/hasDream'
import { money, shortMoney } from '../../../net/money'
import type { GameState, Mine, Player } from '../../../net/protocol'
import type { Slip } from '.'
import { stayLine } from '../abroad'
import { isLastRound, stageNews } from '../closing'
import { casesOf, deed, nameOf, openCases, progressOf, SUBJECT, verdictOf } from '../court'
import { crazeHint } from '../craze'
import { creditNews } from '../credit'
import { dearNews } from '../dearHindsight'
import { caseToAnswer, type DecisionKind, dueGrounds, giftToAnswer, openDecisions } from '../decisions'
import { EXTRA_DICE } from '../dice'
import { justKnown, signed } from '../fame'
import { giftWords } from '../gifts'
import { repayHint, rollHint } from '../hints'
import { hobbyLine } from '../hobby'
import { coverHindsight, coverOf, justEnded } from '../insurance'
import { endingNews, marketHint, priceMove, stakeIn } from '../investing'
import { openedByOthers, openedWords } from '../landmarkNews'
import { canBuild, nextPart, offeredWords } from '../landmarks'
import { loanHint } from '../loanHint'
import { pensionHint } from '../pension'
import { dreamOf, hasEscaped } from '../progress'
import { takenFrom, takenWords } from '../quarters'
import { secondTurn } from '../race'
import { dealNews, percent, rateNews } from '../rates'
import { justLeft, monthNews, stayHindsight } from '../residency'
import { billWords, contractWords, rowResult } from '../rows'
import { runwayNow, runwayOf } from '../runway'
import { sleepingLine } from '../sleeping'
import { hasTax, owedLate, whenDue } from '../tax'
import type { ThingName } from '../things'
import { owedVAT, vatStanding } from '../vat'
import { plural, withArticle } from '../words'
import { dreamCheaper, worldCost, worldEffect } from '../world'
import { isOnce, whichOnce } from './once'

/** Everything that the start of a turn may have to say or to settle, by name. */
export type HomeName =
  // to settle, each with a card of its own
  | 'suit' | 'gift' | 'grounds' | 'tax' | 'vat' | 'dream' | 'cover' | 'rate' | 'stay' | 'hobby' | 'partner'
  | 'asked' | 'honour' | 'sleeping' | 'part'
  // letters that want nothing
  | 'ministry' | 'registered'
  // what has happened
  | 'verdict' | 'world' | 'quarters' | 'landmark' | 'row' | 'dreamLife' | 'hobbyNews' | 'famous' | 'stage' | 'rates' | 'ending' | 'papers' | 'credit' | 'known' | 'wedding'
  | 'case' | 'hotel' | 'borrowed' | 'coverEnded' | 'deal' | 'reply' | 'near' | 'again' | 'dice' | 'lesson'
  // what goes on
  | 'car' | 'hobbyCosts' | 'taxToCome' | 'turnover' | 'hidden' | 'holds' | 'contract' | 'rowBill' | 'runway'
  // advice
  | 'aim' | 'loans' | 'market' | 'repay' | 'pension'

interface Turn { state: GameState; me: Player; mine: Mine | null }
type Said = Pick<Slip, 'words' | 'laptop' | 'phone' | 'quiet' | 'mark'>

export interface Home {
  /** The thing it is on. A name has a plate only in The Good Life, and the keys are only in The Grind. */
  on: ThingName | ((turn: Turn) => ThingName)
  rank: Slip['rank']
  /** It waits for an answer, or can be opened. */
  mark?: true
  /** Always in the name of its thing and inside it, and never sticking out, as it is the same on most turns. */
  quiet?: true
  /** The page of its thing says all of it, or there is no more to say. */
  inside?: true
  say: (turn: Turn) => Said | null
}

const NARROW = 14
/** A name as long as a slip on a phone has room for, which cuts it there and not in the whole words. */
const brief = (words: string) => (words.length > NARROW ? `${words.slice(0, NARROW - 1).trimEnd()}…` : words)
const say = (words: string | null | false | undefined, laptop: string, phone: string): Said | null => (words ? { words, laptop, phone: brief(phone) } : null)

const plate = ({ me }: Turn): ThingName => (me.ring === 'outer' ? 'plate' : 'book')
const settles = (kind: DecisionKind, { state, me }: Turn) => openDecisions(state, me).includes(kind)

const lower = (words: string) => words.charAt(0).toLowerCase() + words.slice(1)
const WORTH_SAYING = 0.5 // of the way to the line for VAT

/** Where each has its home, and what it says there: whole, in two lines on a laptop and in one on a phone. One that is missing does not build. */
export const HOMES: Record<HomeName, Home> = {
  suit: { on: plate, rank: 'roll', mark: true, say: ({ state, me }) => {
    const suit = caseToAnswer(state, me)
    const them = suit && nameOf(state, suit.fromId)
    return say(suit && `${them} is taking you to court. ${deed(suit, state)}`, 'A case to answer', 'Court')
  } },
  gift: { on: (turn) => { const kind = giftToAnswer(turn.me)?.kind; return kind === 'weekend' ? 'passport' : kind === 'seat' ? plate(turn) : 'book' }, rank: 'roll', mark: true, say: ({ state, me }) => {
    const gift = giftToAnswer(me)
    return say(gift && `A present from ${nameOf(state, gift.fromId)}: ${giftWords(gift).what}`, 'A present', 'A present')
  } },
  grounds: { on: plate, rank: 'roll', mark: true, say: (turn) => {
    const ground = settles('grounds', turn) && dueGrounds(turn.me)
    const them = ground && nameOf(turn.state, ground.byId)
    return say(ground && `You could take ${them} to court over ${SUBJECT[ground.kind]}`, `Take ${them} to court?`, 'Sue?')
  } },
  tax: { on: 'book', rank: 'due', mark: true, say: ({ me: { ministry } }) => say(ministry?.late && `Your tax return is late: ${money(owedLate(ministry.late))} today`, 'Your tax return is late', 'Tax late') },
  vat: { on: 'book', rank: 'due', mark: true, say: ({ me: { vat } }) => say(vat?.late && `You have yet to register for VAT: ${money(owedVAT(vat.late))} today`, 'You are late to register for VAT', 'VAT late') },
  dream: { on: 'dream', rank: 'due', mark: true, say: () => null }, // the frame says it on every turn, somebody else's too: plainNews.ts
  cover: { on: 'book', rank: 'roll', mark: true, say: ({ me }) => { const { quote } = coverOf(me); return say(quote && `Insurance offer: ${quote.name}, until you roll`, 'Cover, until you roll', 'Cover') } },
  rate: { on: 'book', rank: 'due', mark: true, say: (turn) => { const fix = settles('rate', turn) && percent(turn.state.rates!.fix); return say(fix && `You can fix your rate at ${fix}`, `Fix your rate at ${fix}?`, `Fix at ${fix}?`) } },
  stay: { on: 'passport', rank: 'due', mark: true, say: (turn) => say(settles('stay', turn) && `Your hotel, ${turn.me.residency!.place.name}: stay on, or leave?`, 'Stay on?', 'Stay?') },
  hobby: { on: 'book', rank: 'due', mark: true, say: (turn) => say(settles('hobby', turn) && `${turn.me.hobby!.name}: keep it up, or stop?`, `${turn.me.hobby?.name}: keep it up?`, 'Hobby?') },
  partner: { on: 'book', rank: 'brought', mark: true, say: (turn) => {
    const partner = settles('partner', turn) && turn.me.partner
    return say(partner && `You are seeing ${partner.name}, ${withArticle(partner.job)}: ${plural(partner.clues.length, 'thing')} noticed`, `You are seeing ${partner && partner.name}`, partner ? partner.name : '')
  } },
  asked: { on: 'book', rank: 'due', mark: true, say: ({ mine }) => say(mine?.hidden?.asking && `The Ministry would like to know about ${money(mine.hidden.tax)} of tax. Only you can see this`, 'The Ministry has a question', 'A question') },
  honour: { on: plate, rank: 'due', mark: true, say: ({ mine }) => say(mine?.honours?.letter && `${mine.honours.letter.title}. Only you can see this`, 'A letter in confidence', 'A letter') },
  sleeping: { on: 'book', rank: 'cost', say: ({ mine }) => {
    const line = mine?.sleeping && [mine.sleeping.news, sleepingLine(mine.sleeping)].filter(Boolean).join(' ')
    const told = say(line, mine?.sleeping?.inCar ? 'Where you are sleeping' : 'News from home', mine?.sleeping?.inCar ? 'Tonight' : 'Home')
    return told && { ...told, mark: mine?.sleeping?.inCar }
  } },
  part: { on: plate, rank: 'advice', mark: true, say: ({ state, me }) => {
    const part = !isLastRound(state) && canBuild(state, me) && nextPart(state, me)
    return say(part && `You can build a part of ${offeredWords(state)} for ${shortMoney(part.cost)}`, `Build a part, ${part && shortMoney(part.cost)}`, 'Build a part')
  } },

  ministry: { on: 'book', rank: 'due', mark: true, say: ({ me: { ministry, taxes } }) => { const news = ministry?.news ?? taxes?.news; return say(news && `A letter from the Ministry: ${news.title}`, 'A letter from the Ministry', 'A letter') } },
  registered: { on: 'book', rank: 'due', mark: true, say: ({ me: { vat } }) => say(vat?.news && `A letter from the Ministry: ${vat.news.title}`, 'A letter about your VAT', 'VAT letter') },

  verdict: { on: plate, rank: 'cost', say: ({ state, me }) => {
    const ended = casesOf(state, me).filter(({ phase }) => phase === 'over')
    const fresh = whichOnce('tgw-cases', ended.map(({ id }) => id), state)
    const told = ended.filter(({ id }) => fresh.includes(id)).flatMap((suit) => { const verdict = verdictOf(suit, state, me); return verdict ? [{ ...verdict, about: SUBJECT[suit.kind] }] : [] })
    return say(told.map(({ title, about, money: paid, name }) => [`${title}, over ${about}.`, paid, name].filter(Boolean).join(' ')).join(' '), told[0]?.title, 'Court')
  } },
  world: { on: 'book', rank: 'cost', say: ({ state, me }) => {
    const { world } = state
    if (!world || !isOnce(`tgw-world-${world.phase}`, true, state)) return null
    const dream = world.phase === 'on' && !hasDream(me) && me.ring === 'outer' ? dreamOf(state, me) : undefined
    return say([world.body, worldEffect(world, state, me), worldCost(world, me.id), dream && dreamCheaper(dream)].filter(Boolean).join(' '), world.title, 'The news')
  } },
  quarters: { on: plate, rank: 'cost', say: ({ state, me }) => {
    const taken = takenFrom(state, me.id)
    const fresh = whichOnce('tgw-empire', taken.map(({ seq }) => `${seq}`), state)
    return say(taken.filter(({ seq }) => fresh.includes(`${seq}`)).map((each) => takenWords(state, each, me)).join(' '), 'A quarter was taken from you', 'Quarter lost')
  } },
  landmark: { on: plate, rank: 'brought', say: ({ state, me }) => {
    const done = openedByOthers(state, me.id)
    const fresh = whichOnce('tgw-empire', done.map(({ seq }) => `${seq}`), state)
    return say(done.filter(({ seq }) => fresh.includes(`${seq}`)).map((each) => openedWords(state, each)).join(' '), 'A landmark has opened', 'A landmark')
  } },
  row: { on: 'book', rank: 'cost', say: ({ state, me }) => {
    const { row } = state
    const told = row && (row.phase === 'papers' || (row.phase === 'over' && (row.came !== undefined || row.lines.some(({ playerId }) => playerId === me.id))))
    if (!told || !isOnce(`tgw-row-${row.id}-${row.phase}`, true, state)) return null
    if (row.phase === 'over' && row.came === undefined) return say(`${row.body} ${row.title} is over, and you keep what it paid.`, `${row.title} is over`, 'In the papers')
    return say(['In the papers.', row.body, me.contract && row.phase === 'papers' && 'You signed, so expect a notice.', rowResult(state, me.id)].filter(Boolean).join(' '), `In the papers: ${lower(row.title)}`, 'In the papers')
  } },
  dreamLife: { on: 'dream', rank: 'brought', say: ({ me }) => say(me.dreamLife?.news, 'A postcard from your dream', 'A postcard') },
  hobbyNews: { on: 'book', rank: 'brought', say: ({ me }) => say(me.hobbyNews, `News of your ${me.hobby ? 'hobby' : 'old hobby'}`, 'Your hobby') },
  famous: { on: plate, rank: 'roll', say: ({ me }) => say(crazeHint(me), 'People are reaching you', 'You are famous') },
  stage: { on: 'book', rank: 'roll', say: ({ state, me }) => say(stageNews(state, me), isLastRound(state) ? 'This is your last turn' : 'The last lap', isLastRound(state) ? 'Your last turn' : 'The last lap') },
  rates: { on: 'book', rank: 'cost', say: ({ state: { rates }, me }) => say(rates && rateNews(rates, me), rates && `The bank asks ${percent(rates.base)} now` || '', rates ? `Rate ${percent(rates.base)}` : '') },
  ending: { on: 'shares', rank: 'cost', inside: true, say: ({ state, me }) => { const told = endingNews(state, me); return say(told.join(' '), told[0]?.split(/\. | was /)[0] ?? '', /bust/.test(told[0] ?? '') ? 'Bust' : 'Bought') } },
  papers: { on: plate, rank: 'cost', say: ({ me: { fame } }) => {
    const news = fame?.news
    return say(news && [news.about && `“${news.about}” has come back.`, news.text, `Reputation ${signed(news.change)}.`, !news.about && "That was your family's doing, not yours."].filter(Boolean).join(' '), `${news && signed(news.change)} ${news?.about ? 'An old story came back' : 'A story about your family'}`, news ? signed(news.change) : '')
  } },
  credit: { on: 'book', rank: 'cost', say: ({ state, me }) => say(me.ring === 'inner' && creditNews(me, state), 'Your credit score moved', 'Credit score') },
  known: { on: plate, rank: 'brought', mark: true, inside: true, say: ({ state, me }) => {
    const { fame } = me
    if (!fame || !justKnown(state, me)) return null
    const start = hasDream(me) ? 'The papers know who you are now.' : `People out here have heard of you. Your reputation starts at ${fame.reputation}.${me.craze?.mark ? ` Saying nothing about that bad offer cost you ${me.craze.mark}.` : ''}`
    return say(`${start} ${fame.name}: ${lower(fame.why)}`, hasDream(me) ? 'The papers know you now' : `New: it starts at ${fame.reputation}`, 'New')
  } },
  wedding: { on: 'book', rank: 'brought', say: ({ state, me: { partner } }) => {
    const wed = partner?.status === 'married' && partner.since === state.turnNo
    return say(wed && [`You are married to ${partner.name}.`, ...(partner.truths ?? [])].join(' '), `Married to ${partner?.name}`, 'Just married')
  } },
  case: { on: plate, rank: 'due', say: ({ state, me }) => {
    const told = openCases(state, me).map((suit) => `Your case ${suit.fromId === me.id ? 'against' : 'with'} ${nameOf(state, suit.fromId === me.id ? suit.toId : suit.fromId)}: ${progressOf(suit, state, me)}`)
    return say(told.join(' '), 'Your case goes on', 'Court')
  } },
  hotel: { on: 'passport', rank: 'brought', say: ({ state, me: { residency: stay, taxes }, me }) => {
    const past = justLeft(state, me)
    const begun = stay && stay.months.length === 0 && [monthNews(stay), taxes?.abroad?.suite && stayLine(taxes.abroad, taxes.abroad.suite)].filter(Boolean).join(' ')
    return say([begun, past && stayHindsight(past), past?.lesson].filter(Boolean).join(' '), begun ? 'Moved in' : 'Moved out', begun ? 'Moved in' : 'Moved out')
  } },
  borrowed: { on: 'book', rank: 'cost', say: ({ state, me }) => say(dearNews(state, me), 'What a dear loan came to', 'A loan ended') },
  coverEnded: { on: 'book', rank: 'cost', say: ({ state, me }) => say(justEnded(state, me).map(coverHindsight).join(' '), 'How your cover turned out', 'Cover ended') },
  deal: { on: 'book', rank: 'brought', say: ({ state: { rates }, me }) => say(rates && dealNews(rates, me), 'How your fixed rate turned out', 'Fixed rate') },
  reply: { on: plate, rank: 'brought', say: ({ mine }) => say(!mine?.honours?.letter && mine?.honours?.reply, 'An answer, in confidence', 'An answer') },
  near: { on: plate, rank: 'advice', say: ({ state, mine }) => say(!mine?.honours?.letter && !mine?.honours?.reply && isOnce('tgw-honour-hint', Boolean(mine?.honours?.near), state) && mine?.honours?.near, 'People speak of you', 'Talk of you') },
  again: { on: 'book', rank: 'advice', quiet: true, say: ({ state, me }) => say(secondTurn(state, me.id)?.short, 'You go again', 'You go again') }, // in sight by the dice
  dice: { on: 'book', rank: 'advice', quiet: true, say: ({ me }) => say(me.boostTurns > 0 && `${EXTRA_DICE} Choose how many to roll.`, 'Extra dice', 'Extra dice') }, // the same
  lesson: { on: 'book', rank: 'cost', say: ({ me: { car } }) => say(!car?.ticking && car?.lesson, 'What became of the car', 'The car') },

  car: { on: 'book', rank: 'due', inside: true, say: ({ me: { car } }) => say(car?.ticking && 'The engine is ticking.', 'The engine is ticking', 'Car is ticking') },
  hobbyCosts: { on: 'book', rank: 'advice', quiet: true, say: ({ me }) => say(hobbyLine(me), me.hobby?.name ?? '', 'Your hobby') },
  taxToCome: { on: 'book', rank: 'due', quiet: true, say: ({ me: { ministry } }) => {
    if (!ministry || !hasTax(ministry) || ministry.late) return null
    const told = say(`Tax to come: ${money(ministry.toCome)}, ${whenDue(ministry)}.${ministry.pot > 0 ? ` You have set ${money(ministry.pot)} aside.` : ''}`, 'Tax due next payday', 'Tax due')
    return told && { ...told, quiet: ministry.dueIn > 1 }
  } },
  turnover: { on: 'book', rank: 'advice', quiet: true, say: ({ me: { vat } }) => say(vat && !vat.registered && vat.turnover >= vat.line * WORTH_SAYING && `Turnover: ${money(vat.turnover)} a year. ${vatStanding(vat)}`, 'Your turnover', 'Turnover') },
  hidden: { on: 'book', rank: 'advice', quiet: true, say: ({ mine }) => say(mine?.hidden && `The Ministry does not know about ${money(mine.hidden.tax)} of tax. You can tell it, in your bank book.`, 'Tax not declared', 'Not declared') },
  holds: { on: 'shares', rank: 'advice', quiet: true, say: ({ state: { companies = [] }, me }) => {
    const held = companies.filter(({ id }) => stakeIn(me, id)).map((company) => `${company.name} at ${money(company.price)}${priceMove(company)}`)
    return say(held.length > 0 && `You hold shares in ${held.join('; ')}.`, 'Your shares', 'Your shares')
  } },
  contract: { on: 'book', rank: 'due', quiet: true, say: ({ state, me }) => say(me.contract && `${me.contract.title}: ${contractWords(me, state.row)}`, 'A contract abroad', 'Abroad') },
  rowBill: { on: 'book', rank: 'due', inside: true, say: ({ me: { rowBill } }) => say(rowBill && `${rowBill.title}. ${billWords(rowBill)}.`, `${money(rowBill?.dues[0] ?? 0)} due next payday`, `Due ${shortMoney(rowBill?.dues[0] ?? 0)}`) },
  runway: { on: 'book', rank: 'due', inside: true, say: ({ me }) => { const runway = runwayOf(me); return say(runway && runwayNow(runway), `You lose ${money(runway?.loss ?? 0)} a month`, `-${money(runway?.loss ?? 0)} a month`) } },

  // Its figure is on the face of the keys, the picture or the passport, so what sticks out is only that there is nothing left to do.
  aim: { on: ({ me }) => (me.ring === 'inner' ? 'keys' : 'passport'), rank: 'brought', quiet: true, say: ({ state, me }) => {
    const told = say(rollHint(me, state), 'You leave next turn', 'You leave next')
    return told && { ...told, quiet: me.ring !== 'inner' || !hasEscaped(me) }
  } },
  loans: { on: 'book', rank: 'advice', say: ({ state, me }) => say(loanHint(me, state), 'What the bank would lend', 'The bank lends') },
  market: { on: 'shares', rank: 'advice', say: ({ state, me }) => say(me.ring === 'inner' && marketHint(state, me), 'You can buy these', 'For sale') },
  repay: { on: 'book', rank: 'advice', say: ({ me }) => say(repayHint(me), 'Repaying would save you', 'Repay?') },
  pension: { on: 'book', rank: 'advice', say: ({ me }) => say(pensionHint(me), 'Your job has a pension', 'A pension') },
}

const NAMES = Object.keys(HOMES) as HomeName[]
/** What can wait for a turn with less to read. Only the first of these is said, and what is told once goes before what comes round again. */
const ADVICE = ['loans', 'market', 'repay', 'pension'] as const satisfies HomeName[]
const ONCE: Partial<Record<HomeName, string>> = { loans: 'tgw-loan-hint', market: 'tgw-market-hint' }
/** The most news that a turn has beside advice. */
const NEWS = 3

export interface Piece extends Slip { name: HomeName; on: ThingName }

/** All that there is to say as this player's turn begins, in the order of the list above. At any other time there is nothing. */
export function piecesOf(state: GameState, me: Player, mine: Mine | null): Piece[] {
  if (state.phase !== 'roll' || state.turnId !== me.id) return []
  const turn = { state, me, mine }
  const told = NAMES.flatMap((name): Piece[] => {
    const { on, rank, mark, quiet, say: tell } = HOMES[name]
    const said = tell(turn)
    return said ? [{ key: name, name, rank, mark, quiet, until: mark ? 'settled' : 'roll', on: typeof on === 'function' ? on(turn) : on, ...said }] : []
  })
  const isAdvice = ({ name }: Piece) => ADVICE.some((advice) => advice === name)
  const news = told.filter((piece) => !isAdvice(piece))
  const free = openDecisions(state, me).length === 0 && news.filter(({ quiet }) => !quiet).length < NEWS
  const advice = free ? ADVICE.flatMap((name) => told.filter((piece) => piece.name === name)).find(({ name }) => !ONCE[name] || isOnce(ONCE[name], true, state)) : undefined
  return advice ? [...news, advice] : news
}
