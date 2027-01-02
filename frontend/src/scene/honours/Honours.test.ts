import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Happening } from '../../net/protocol'
import { useGame } from '../../net/store'
import { mount } from '../../ui/logic/testMount'
import { director } from '../camera/director'
import type { Subject } from '../camera/director'
import { Honours } from './Honours'

vi.mock('./Ceremony', () => ({ default: () => null }))

let screen: ReturnType<typeof mount<object, unknown>>
beforeEach(() => {
  screen = mount(Honours)
  screen.render({})
})
afterEach(() => {
  screen.unmount()
  director.leave('board', 'piece', 'house', 'dream', 'town', 'place')
  useGame.setState({ happened: [] })
})
const honour = () => {
  useGame.setState({ happened: [{ seq: 1, kind: 'honoured', playerId: 'bea' } as Happening] })
  return Boolean(screen.render({}))
}

it('has a ceremony at the board', () => expect(honour()).toBe(true))

it.each<[string, Subject, boolean]>([
  ['the whole bay is in view', { kind: 'board', view: 'wide' }, true],
  ['the camera is with a piece that has just arrived', { kind: 'piece' }, true],
  ['the house is looked at', { kind: 'house' }, false],
  ['a dream is', { kind: 'dream', dreamId: 'lake-cabin', plot: 0 }, false],
  ['they are at a town', { kind: 'town', playerId: 'bea' }, false],
  ['they are at a real place', { kind: 'place', placeId: 'inn' }, false],
])('has one or leaves it out while %s', (_, subject, shown) => {
  director.ask(subject, 'theirs')
  expect(honour()).toBe(shown)
})
