import { expect, it } from 'vitest'
import { COLOURS } from '../net/protocol'
import { player, state } from '../ui/logic/testState'
import { usualChoices } from './usualChoices'

const me = player({ piece: 'jet', colour: COLOURS[1], dreamId: 'aqualot' })
const other = player({ id: 'bea', colour: COLOURS[2] })
const table = state([me, other], { phase: 'lobby' })

it('asks for the piece, colour and dream from last time', () => {
  expect(usualChoices(table, me, { piece: 'horse', colour: COLOURS[3] }, 'starbonne')).toEqual([
    { type: 'setPiece', piece: 'horse', colour: COLOURS[3] }, { type: 'setDream', dreamId: 'starbonne' },
  ])
})

it('keeps the colour it was given if somebody has the usual one', () => {
  expect(usualChoices(table, me, { piece: 'horse', colour: COLOURS[2] })).toEqual([{ type: 'setPiece', piece: 'horse', colour: COLOURS[1] }])
})

it('asks for nothing it already has, or never chose', () => {
  expect(usualChoices(table, me, null)).toEqual([])
  expect(usualChoices(table, me, { piece: 'jet', colour: COLOURS[1] }, 'aqualot')).toEqual([])
  expect(usualChoices(table, me, { piece: 'jet', colour: COLOURS[2] })).toEqual([])
})
