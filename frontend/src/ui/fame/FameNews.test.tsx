import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Player } from '../../net/protocol'
import { player, state } from '../logic/testState'
import { FameNews } from './FameNews'

it('introduces somebody without a dream on the turn they became known, and not again', () => {
  const me = player({ ring: 'outer', fame: { reputation: 40, style: 'builder', name: 'The builder', about: '', why: 'You bought one thing.', since: 5, past: [] } })
  const said = (turnNo: number) => renderToStaticMarkup(<FameNews state={state([me], { turnNo })} me={me} />)
  expect(said(5)).toContain('People out here have heard of you. Your reputation starts at 40. The builder: you bought one thing.')
  expect(said(7)).toBe('')
  const silent = { ...me, craze: { mark: 10 } as Player['craze'] }
  expect(renderToStaticMarkup(<FameNews state={state([silent], { turnNo: 5 })} me={silent} />)).toContain('Saying nothing about that bad offer cost you 10.')
  const dreamer = { ...me, dreamTurn: 5 }
  expect(renderToStaticMarkup(<FameNews state={state([dreamer], { turnNo: 7 })} me={dreamer} />)).toContain('The papers know who you are now. The builder')
})
