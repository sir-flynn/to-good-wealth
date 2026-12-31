import { expect, it } from 'vitest'
import { MOVE_PANEL } from '../../ui/turn/movePanel'
import { WAY_IN, wayBack } from './focus'

const button = (isConnected: boolean, wayIn: string | null = null) => ({ isConnected, getAttribute: () => wayIn })
const [door, move] = [button(true, 'door'), button(true)]
const page: Record<string, typeof door> = { [`[${WAY_IN}="door"]`]: door, [`#${MOVE_PANEL}`]: move }
const find = (selector: string) => page[selector] ?? null

it('gives the keyboard back to where it was, to the same button made anew, or to the move', () => {
  const was = button(true)
  expect(wayBack(was, find)).toBe(was)
  expect(wayBack(button(false, 'door'), find)).toBe(door)
  expect(wayBack(button(false, 'offer'), find)).toBe(move)
  expect(wayBack(button(false), find)).toBe(move)
  expect(wayBack(button(false), () => null)).toBeNull()
})
