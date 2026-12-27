import { create } from 'zustand'
import { startConnection, useGame } from '../net/store'
import { gameLink } from '../privacy/address'
import { aboutLink, onAboutPage } from './address'

/**
 * Whether the reel is on. It has an address of its own, so the browser's Back button leaves it. `entering` is for somebody who left it
 * to start or join a game, and only has to say who they are.
 */
export const useReelOpen = create(() => ({ open: onAboutPage(), entering: false }))

/** Somebody who came straight here has not yet looked for a seat they may hold. That waits, so that no game arrives in the middle of the reel. */
let connected = false
let cameFromGame = false

export function connect() {
  if (connected) return
  connected = true
  startConnection()
}

/** True while a seat from an earlier visit may be waiting on the other side. */
export const seatNotYetSought = () => !connected

export function openReel() {
  if (useGame.getState().status !== 'idle') return
  cameFromGame = true
  history.pushState(null, '', aboutLink())
  useReelOpen.setState({ open: true, entering: false })
}

export function closeReel(entering = false) {
  useReelOpen.setState({ entering })
  if (cameFromGame) return history.back() // which leaves no trace of the reel behind; see below
  history.replaceState(null, '', gameLink())
  useReelOpen.setState({ open: false })
}

/** Follows the browser's own Back and Forward buttons. */
export function watchAddress(): () => void {
  const follow = () => {
    const { open } = useReelOpen.getState()
    if (onAboutPage() === open) return
    if (!open && useGame.getState().status !== 'idle') return history.back() // never over a real game
    cameFromGame = !open
    useReelOpen.setState({ open: !open })
  }
  window.addEventListener('popstate', follow)
  return () => window.removeEventListener('popstate', follow)
}
