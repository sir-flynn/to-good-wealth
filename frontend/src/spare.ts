import { type ComponentProps, type ElementType, type FC, lazy } from 'react'
import { create } from 'zustand'
import { useGame } from './net/store'
import { persist } from './persist'

// What the game goes on without until it is there: the board and all that is on it, the sound, and what only looks better. None of it ever has the
// page reload. It is asked for again and again, and at once when the line is back.

/** So many failures with a line there, and the browser may be one that never asks twice for a file that did not come. */
const SUSPICIOUS = 3

/** What the board is called among the things that are missing. It has words of its own. */
export const BOARD = 'the board'

/** What does not come although there is a line, and whether the player has waved away the words about it. */
export const useMissing = create<{ parts: readonly { what: string }[]; waved: boolean }>()(() => ({ parts: [], waved: false }))

/** Asks for something until it is there. Returns a way to stop, after which nothing more is heard of it. */
export function keepAsking<T>(what: string, fetchIt: () => Promise<T>, onThere: (it: T) => void, onFailure: (error: unknown) => void = () => {}): () => void {
  const part = { what }
  const found = () => useMissing.setState(({ parts }) => (parts.includes(part) ? { parts: parts.filter((each) => each !== part) } : {}))
  let over = false
  let why: unknown
  const attempt = () => fetchIt().then((it) => {
    if (over) return
    found()
    onThere(it)
  }, (error: unknown) => {
    why = error
    throw error
  })
  const stop = persist(attempt, (failures) => {
    if (failures >= SUSPICIOUS && useGame.getState().status !== 'reconnecting') useMissing.setState(({ parts }) => (parts.includes(part) ? {} : { parts: [...parts, part], waved: false }))
    onFailure(why)
  })
  return () => {
    over = true
    stop()
    found()
  }
}

/** The same for whoever can wait: it never fails, unless it is not wanted any more. */
export function untilThere<T>(what: string, fetchIt: () => Promise<T>, unwanted?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (unwanted?.aborted) return reject(unwanted.reason)
    const drop = () => {
      stop()
      reject(unwanted!.reason)
    }
    const stop = keepAsking(what, fetchIt, (it) => {
      unwanted?.removeEventListener('abort', drop)
      resolve(it)
    })
    unwanted?.addEventListener('abort', drop, { once: true })
  })
}

/** A part of the page that leaves its gap until it is there. */
export const spare = <Name extends string, Part extends ElementType>(what: string, fetchIt: () => Promise<Record<Name, Part>>, name: Name) =>
  lazy(() => untilThere(what, fetchIt).then((module) => ({ default: module[name] as unknown as FC }))) as unknown as FC<ComponentProps<Part>>
