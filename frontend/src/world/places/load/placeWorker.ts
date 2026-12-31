import type { Site } from '../../maps/site'
import type { Making } from '../about'
import type { PlaceDetail } from '../detail'
import { making as gleneagles } from '../gleneagles/making'
import { makingOf } from '../plain/making'
import type { Heights } from '../plain/relief'
import type { Look } from '../plain/view'
import type { Pen } from '../kit/land/plan'
import { buffersIn, makePieces, type Piece } from './pieces'

/** First what is wanted, and then a word for each next piece. */
export type Ask = { id: string; site: Site; look?: Look; relief?: Heights[]; detail: PlaceDetail } | 'next'
export type Answer = { piece: Piece } | { done: true } | { problem: string }

const makings: Record<string, Making> = { 'the-gleneagles-hotel': gleneagles }

function penFor(width: number, height: number): Pen {
  const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
  if (!pen) throw new Error('This browser gives the worker nothing to paint on')
  return pen
}

let pieces: Generator<Piece> | null = null
const answer = (message: Answer, transfer: Transferable[] = []) => self.postMessage(message, { transfer })

/** Builds a place and paints its ground away from the page. */
self.addEventListener('message', ({ data }: MessageEvent<Ask>) => {
  try {
    if (data !== 'next') {
      const making = makings[data.id] ?? makingOf(data.id, data.site, data.look, data.relief)
      if (!making) throw new Error(`Nobody has built "${data.id}"`)
      pieces = makePieces(making, data.site, data.detail, penFor)
    }
    const next = pieces?.next()
    if (!next || next.done) answer({ done: true })
    else answer({ piece: next.value }, buffersIn(next.value))
  } catch (error) {
    answer({ problem: error instanceof Error ? error.message : String(error) })
  }
})
