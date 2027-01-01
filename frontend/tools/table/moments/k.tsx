import { useState } from 'react'
import advice from '../../../../backend/internal/game/content/advice.json'
import approach from '../../../../backend/internal/game/content/approach.json'
import bills from '../../../../backend/internal/game/content/bills.json'
import honours from '../../../../backend/internal/game/content/honours.json'
import letters from '../../../../backend/internal/game/content/letters.json'
import sleeping from '../../../../backend/internal/game/content/sleeping.json'
import taxWords from '../../../../backend/internal/game/content/tax.json'
import vatWords from '../../../../backend/internal/game/content/vat.json'
import type { Card, GameState, Mine, Player } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { setTips } from '../../../src/ui/guide/tips'
import { OfferLetter } from '../../../src/ui/honours/OfferLetter'
import { Hud } from '../../../src/ui/Hud'
import { card, holding } from '../../../src/ui/logic/testState'
import { Dialog } from '../../../src/ui/common/Dialog'
import { fetchPapers } from '../../../src/ui/table/papers/usePapers'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'

await fetchPapers() // which a game does as it begins

function InGame({ tips = false }: { tips?: boolean }) {
  useState(() => {
    setTips(tips)
    useGame.setState({ status: 'open', letters: null })
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
  })
  return <Hud />
}

const moment = (name: string, state: GameState, more: Partial<Drawn> & { tips?: boolean } = {}): Drawn => ({ name: `k ${name}`, state, show: () => <InGame tips={more.tips} />, ...more })
const dealt = (it: Card, me: Partial<Player> = {}, more: Partial<GameState> = {}) => evening(me, { phase: 'card', card: it, ...more })
const outside = (it: Card, me: Partial<Player> = {}, more: Partial<GameState> = {}) => goodLife(me, { phase: 'card', card: it, ...more })
const theirs = { turnId: 'rafe', waiting: ['rafe'] }

const stall = holding({ id: 'stall', kind: 'business', class: 'stall', name: 'Market stall', mortgage: 0, cashflow: 230 })
const month: Partial<Player> = {
  cash: 13_198, salary: 8400, tax: 2100, living: 3803, profession: 'Barista', holdings: [stall], loans: [{ id: 'student', name: 'Student loan', balance: 27_000, payment: 270 }],
  finances: { passive: 230, income: 8630, expenses: 6173, cashflow: 2457 }, cashMoves: [{ change: 2457, why: 'Payday' }],
}
const payday = card({ id: 'pay', kind: 'payday', title: 'Payday', body: 'Money in, money out. See what stayed.', cashflow: 2457 })
const busy: Partial<Player> = {
  ...month, cash: 123_456_789, children: 3, perChild: 300, residency: { place: { id: 'p', name: 'The Balmoral on Princes Street', category: 'hotel', lat: 0, lng: 0 }, cost: 2200, months: [{}] } as never,
  hobby: { id: 'bees', name: 'Beekeeping', monthly: 90, brings: 40, spent: 270, paydays: 3, gives: 'honey' }, partner: { name: 'Wilhelmina', monthly: 240, status: 'married' } as never,
  finances: { passive: 230, income: 8630, expenses: 9200, cashflow: -570, pension: 400 }, insurance: { policies: [{ id: 'i', left: 3, premium: 75 }], past: [] } as never,
}

const mot = card({ id: 'mot', kind: 'bill', title: 'Failed its MOT', body: bills.find(({ title }) => title === 'Failed its MOT')!.body, cost: 540 })
const paid = (cost: number, why: string, cash: number): Partial<Player> => ({ cash, cashMoves: [{ change: -cost, why }] })
const longest = [...bills].sort((a, b) => b.title.length + b.body.length - a.title.length - a.body.length)[0]!
const legacy = { name: 'The Plain Bill', line: '', by: 'Rafe', byId: 'rafe', colour: '#D9B36C', turn: 1, worth: 1, saved: 900 }
const fresh = { playerId: 'me', ring: 'inner' as const, dice: [3], from: 1, to: 4, seq: 1 } as never as NonNullable<GameState['lastRoll']>

const due = { untaxed: 1380, free: 1000, rate: 40, tax: 152, pot: 0, monthly: 28, fine: 100 }
const taxReturn = card({ id: 'due', kind: 'tax', from: 'ministry', title: taxWords.return.title, body: taxWords.return.body, return: due, tax: { answers: ['Send it and pay', 'Send it, and ask for time', 'Deal with it later'], costs: [152, 0, 0] } })
const big = { ...due, untaxed: 1_234_567, tax: 493_426, pot: 120_000, monthly: 65_000 }
const vat = vatWords.questions.due
const registers = card({ id: 'vat', kind: 'tax', from: 'ministry', vat: 'due', title: vat.title, body: vat.body.replaceAll('{turnover}', '£96,400').replaceAll('{line}', '£90,000').replace(/\{\w+\}/g, '£1,240'), aside: vat.aside, tax: { answers: vat.answers, costs: [0, 0, 400], notes: vat.notes.map((note) => note.replace(/\{\w+\}/g, '£1,240')) } })
const untrue = approach.falseLetter
const doubt = { pays: 0, fee: untrue.check, clues: [] }
const borrowed = card({ id: 'false', kind: 'tax', from: 'ministry', title: untrue.title, body: untrue.body, approach: doubt, tax: { answers: untrue.answers, costs: [untrue.fee, 0] } })
const checked: Card = { ...borrowed, approach: { ...doubt, check: { clean: false, title: 'Nobody has heard of it', body: 'The Ministry has a real number. It is not the one in this letter.' } as never } }
const found: Card = { ...borrowed, cost: untrue.fee, taken: true, approach: { ...doubt, reveal: { kind: 'scam', title: untrue.ending.title, body: untrue.ending.body, back: 0, signs: untrue.signs as never } }, tax: { ...borrowed.tax!, outcome: { chosen: 0, result: 'kept', text: '', paid: untrue.fee } } }
const sent: Card = { ...taxReturn, stamp: 'paid', taken: true, tax: { ...taxReturn.tax!, outcome: { chosen: 0, result: 'sent', text: taxWords.sent[0]!, paid: 152 } } }

const everyLetter = letters.letters.flatMap(({ title, real, empty }) => [real, empty].map((words) => ({ title, ...words })))
const wordy = everyLetter.sort((a, b) => b.body.length - a.body.length)[0]!
const fromTenants = card({
  id: 'people', kind: 'letter', title: wordy.title, body: wordy.body,
  publicity: { answers: [letters.right, letters.leave], costs: [134_000, 0], problem: { group: 'tenants', name: 'Tenants', size: 3, why: 'you own three homes that are let, and one of them has a boiler with opinions' } },
})
const answered: Card = { ...fromTenants, taken: true, publicity: { ...fromTenants.publicity!, outcome: { chosen: 0, change: 1, reputation: 59, text: wordy.right, notes: [], lesson: '', paid: 134_000, because: 'That is settled for good. After your dream it would have cost £670,000.' } } }

const sums = card({ id: 'sums', kind: 'bill', title: sleeping.tableTitle, body: sleeping.tableBody })
const home: Mine = { sleeping: { question: { title: sleeping.title, body: sleeping.body.replace('{home}', '£1,450'), answers: sleeping.answers, costs: [0, 0, 0], notes: sleeping.notes.map((note) => note.replace('{home}', '£1,450')) }, home: 1450, costs: 200, goHome: 0, paydays: 0, left: 0, saved: 0, cost: 0 } }

/** As it is opened from the line about it, before a roll. */
const Offered = () => <Dialog title="A letter in confidence" onClose={() => {}}><div style={{ display: 'grid', gap: 12 }}><OfferLetter letter={{ ...honours.letters[1]!, answers: honours.answers }} to="Maximilian" act={() => {}} busy={false} /></div></Dialog>

export const moments: Drawn[] = [
  moment('bill', dealt(mot, paid(540, mot.title, 10_201))),
  moment('longest bill', dealt(card({ id: 'l', kind: 'bill', title: longest.title, body: longest.body, cost: 720, covered: 500, saved: 720 }), { cash: 6_100, cashMoves: [{ change: -720, why: longest.title }] }, { legacy, lastRoll: { ...fresh, borrowed: 6000 } })),
  moment('baby', dealt(card({ id: 'b', kind: 'baby', title: 'A new arrival', body: 'Tiny, loud and already the head of the household.', cashflow: -300 }))),
  moment('business', dealt(card({ id: 'c', kind: 'company', effect: 'windfall', stage: 1, about: 'The Crumpet and Semaphore Company', title: 'A glowing review', body: 'A stranger with many followers said something kind. There is a queue.', gain: 12_000, taken: true }))),
  moment('business closed', outside(card({ id: 'c', kind: 'company', effect: 'close', about: 'Concept cafe', title: 'It did not work out', body: 'Many new businesses close within five years, and this was one. The company’s debts end with it. You keep the lessons.', cashflow: -64_000, taken: true }))),
  moment('payday', dealt(payday, month)),
  moment('short payday', dealt({ ...payday, title: 'Payday, technically', body: 'More went out than came in. Something needs to change.', cashflow: -970 }, busy)),
  moment('payday in The Good Life', outside({ ...payday, cashflow: 612_000 })),
  moment('fresh start', dealt(mot, { cash: 2000, skipTurns: 2 }, { lastRoll: { ...fresh, freshStart: { sold: ['Market stall', 'Three terraces in a row'], cleared: 12_000, cash: 2000, pot: 300, tax: 900 } } })),
  moment('return', dealt(taxReturn)),
  moment('largest return', dealt({ ...taxReturn, return: big }, { cash: 900, name: 'Maximilian-Alexander' })),
  moment('return sent', dealt(sent)),
  moment('VAT', dealt(registers)),
  moment('false letter', dealt(borrowed)),
  moment('false letter checked', dealt(checked)),
  moment('false letter found out', dealt(found)),
  moment('letter of others', evening({}, { ...theirs, phase: 'card', card: card({ id: 'x', kind: 'tax', from: 'ministry' }) })),
  moment('demand', outside(card({ id: 'd', kind: 'tax', from: 'ministry', title: advice.enquiry.title, body: advice.enquiry.bad.replace(/\{\w+\}/g, '£5,360'), cost: 53_600, stamp: 'paid' }))),
  moment('letter from people', outside(fromTenants)),
  moment('letter from people answered', outside(answered)),
  moment('hard month', dealt(sums, { cash: 120 }), { mine: home }),
  moment('hard month answered', dealt(sums, { cash: 120 }), { mine: { sleeping: { ...home.sleeping!, question: { ...home.sleeping!.question!, outcome: { chosen: 0, result: 'kept' as never, text: sleeping.results[0]! } } } } }),
  moment('escape', goodLife({ ...month, cash: 640_000, escapedTurn: 200, outerIncome: 670_000, pension: { rate: 5, pot: 600, own: 400, employer: 200, years: 3, growth: 2 } as never, ring: 'outer', holdings: [{ ...stall, cashflow: 286_000 }, holding({ id: 's', kind: 'shares', class: 'JAM', name: 'Municipal Jam', cashflow: 324_000 })], carried: { paid: 670_000, cleared: 30_000, loans: ['Student loan'] } })),
  moment('opening', evening({ ...month, holdings: [{ ...stall, tied: true }] }, { turnNo: 1, lastRoll: null, log: [] }), { tips: true }),
  { name: 'k knighthood', state: goodLife(), show: () => <Offered /> },
]
