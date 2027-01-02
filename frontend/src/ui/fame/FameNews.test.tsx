import { expect, it } from 'vitest'
import type { Player } from '../../net/protocol'
import { player, state } from '../logic/testState'
import { piecesOf } from '../logic/slips/homes'

it('introduces somebody without a dream on the turn they became known, and not again', () => {
  const me = player({ ring: 'outer', fame: { reputation: 40, style: 'builder', name: 'The builder', about: '', why: 'You bought one thing.', since: 5, past: [] } })
  const said = (turnNo: number, who = me) => piecesOf(state([who], { phase: 'roll', turnNo }), who, null).find(({ name }) => name === 'known')?.words
  expect(said(5)).toContain('People out here have heard of you. Your reputation starts at 40. The builder: you bought one thing.')
  expect(said(7)).toBeUndefined()
  const silent = { ...me, craze: { mark: 10 } as Player['craze'] }
  expect(said(5, silent)).toContain('Saying nothing about that bad offer cost you 10.')
  const dreamer = { ...me, dreamTurn: 5 }
  expect(said(7, dreamer)).toContain('The papers know who you are now. The builder')
})
