import { beforeEach, expect, it, vi } from 'vitest'
import { useGame } from '../net/store'
import { aboutLink, onAboutPage } from './address'

/** Enough of a browser for the address, the history and its two buttons. */
function visit(address: string) {
  const entries = [address]
  let at = 0
  let onPop = () => {}
  const push = (to: string) => { entries.splice(++at, Infinity, to) }
  const go = (by: number) => { at += by; onPop() }
  const asked: number[] = []
  const pathname = () => entries[at].split('?')[0]
  vi.stubGlobal('location', {
    get pathname() { return pathname() },
    get search() { return entries[at].slice(pathname().length) },
  })
  vi.stubGlobal('history', {
    pushState: (_: unknown, __: string, to: string) => push(to),
    replaceState: (_: unknown, __: string, to: string) => { entries[at] = to },
    back: () => { asked.push(-1) }, // in the browser's own time
  })
  vi.stubGlobal('window', { addEventListener: (_: string, listener: () => void) => { onPop = listener }, removeEventListener: () => { onPop = () => {} } })
  return { push, address: () => entries[at], length: () => entries.length, back: () => go(-1), forward: () => go(1), catchUp: () => { for (const by of asked.splice(0)) go(by) } }
}

const door = async () => {
  vi.resetModules()
  const loaded = await import('./door')
  loaded.watchAddress()
  return { ...loaded, isOpen: () => loaded.useReelOpen.getState().open }
}

beforeEach(() => {
  vi.unstubAllGlobals()
  useGame.setState({ status: 'idle' })
})

it.each([['/about', true], ['/about/', true], ['/', false], ['/about-us', false]])('knows whether %s is the reel', (path, expected) => {
  visit(path)
  expect(onAboutPage()).toBe(expected)
})

it('keeps an invitation on the way in and out', async () => {
  const browser = visit('/?room=K7QMR')
  const { openReel, closeReel, isOpen } = await door()
  expect(aboutLink()).toBe('/about?room=K7QMR')
  openReel()
  expect([isOpen(), browser.address()]).toEqual([true, '/about?room=K7QMR'])
  closeReel()
  browser.catchUp()
  expect([isOpen(), browser.address()]).toEqual([false, '/?room=K7QMR'])
})

it('closes once, however many times it is asked', async () => {
  const browser = visit('/privacy')
  browser.push('/')
  const { openReel, closeReel, isOpen } = await door()
  openReel()
  closeReel()
  closeReel()
  browser.catchUp()
  closeReel()
  browser.catchUp()
  expect([isOpen(), browser.address()]).toEqual([false, '/'])
  openReel()
  closeReel()
  browser.catchUp()
  expect([isOpen(), browser.address()]).toEqual([false, '/'])
})

it('is left with the Back button and found again with Forward', async () => {
  const browser = visit('/')
  const { openReel, isOpen } = await door()
  openReel()
  browser.back()
  expect(isOpen()).toBe(false)
  browser.forward()
  expect(isOpen()).toBe(true)
})

it('becomes the game when somebody came straight to it, invitation and all', async () => {
  const browser = visit('/about?room=K7QMR')
  const { closeReel, entered, useReelOpen } = await door()
  closeReel(true)
  expect(useReelOpen.getState()).toEqual({ open: false, entering: true })
  entered()
  expect(useReelOpen.getState().entering).toBe(false)
  expect([browser.address(), browser.length()]).toEqual(['/?room=K7QMR', 1])
})
