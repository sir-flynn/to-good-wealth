import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { player, state } from '../logic/testState'
import { RollStage } from './RollStage'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
afterEach(() => vi.unstubAllGlobals())

const me = player({ credit: { score: 500, saved: 0, proven: false, cooling: 0, marks: [] } })
const turn = (turnNo: number, told: unknown, who = me) => {
  vi.stubGlobal('sessionStorage', { getItem: () => JSON.stringify(told), setItem: () => {} })
  return renderToStaticMarkup(<RollStage me={who} state={state([who], { phase: 'roll', turnNo })} act={() => {}} busy={false} />)
}

it('introduces loans on one turn of a game, and again in a rematch', () => {
  expect(turn(5, null)).toContain('The bank lends up to £8,000')
  expect(turn(5, { code: 'ABCD', turnNo: 5 })).toContain('The bank lends') // the page was reloaded
  expect(turn(6, { code: 'ABCD', turnNo: 5 })).not.toContain('The bank lends')
  expect(turn(6, { code: 'ABCD', turnNo: 40 })).toContain('The bank lends')
  expect(turn(6, { code: 'WXYZ', turnNo: 5 })).toContain('The bank lends')
})

it('introduces them to somebody who could clear a debt, whose usual advice waits a turn', () => {
  const barista = { ...me, cash: 3500, loans: [{ id: 'card', name: 'Credit card', balance: 1500, payment: 45 }] }
  expect(turn(5, null, barista)).toContain('The bank lends')
  expect(turn(5, null, barista)).not.toContain('Repaying')
  expect(turn(6, { code: 'ABCD', turnNo: 5 }, barista)).toContain('Repaying your credit card')
})
