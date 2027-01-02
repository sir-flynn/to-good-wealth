import { beforeEach, expect, it, vi } from 'vitest'
import type { GameAction } from '../../net/protocol'
import { useGame } from '../../net/store'
import { mount } from '../logic/testMount'
import { useAction } from './useAction'

const sent: GameAction[] = []
beforeEach(() => {
  sent.length = 0
  useGame.setState({ status: 'open', send: ((action: GameAction) => { sent.push(action) }) as never })
})

it('says which card an answer is for, as it was drawn, and adds nothing to any other move', () => {
  vi.spyOn(performance, 'now').mockReturnValue(10_000)
  const { render, unmount } = mount(({ card }: { card?: string }) => useAction(card))
  const first = render({ card: 'card-7' })
  first.act({ type: 'answer', option: 1 })
  first.act({ type: 'done' })
  render({ card: 'card-8' }).act({ type: 'answer', option: 0, ref: 'row-3' })
  first.act({ type: 'answer', option: 2 }) // a press that was on its way as the next card came
  render({}).act({ type: 'answer', option: 0 })
  expect(sent).toEqual([{ type: 'answer', option: 1, card: 'card-7' }, { type: 'done' }, { type: 'answer', option: 0, ref: 'row-3', card: 'card-8' }, { type: 'answer', option: 2, card: 'card-7' }, { type: 'answer', option: 0 }])
  unmount()
})
