import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { player, state } from '../logic/testState'
import { FameNews } from './FameNews'

it('introduces somebody without a dream on the turn they became known, and not again', () => {
  const me = player({ ring: 'outer', fame: { reputation: 40, style: 'builder', name: 'The builder', about: '', why: 'You bought one thing.', since: 5, past: [] } })
  const said = (turnNo: number) => renderToStaticMarkup(<FameNews state={state([me], { turnNo })} me={me} />)
  expect(said(5)).toContain('People know who you are now. The builder: you bought one thing.')
  expect(said(7)).toBe('')
})
