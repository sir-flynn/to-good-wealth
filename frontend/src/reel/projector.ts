import { createStore } from 'zustand/vanilla'
import type { Beat, Scene } from './script'

export interface Frame {
  scene: number
  beat: Beat
  /** Goes up with every beat, so that the same one shown twice is still news. */
  count: number
  /** The dice and the piece have come to rest. */
  landed: boolean
  /** How far through the scene, 0 to 1. */
  progress: number
  /** The button being pressed, by the reel rather than the viewer. */
  pressing: Beat['presses']
  over: boolean
}

/** How a beat comes on: following from the last one, or put there with nothing in between. */
export type Entrance = 'step' | 'jump'

interface Options {
  scenes: Scene[]
  /** Puts a beat on the board and returns how many milliseconds the board needs to act it out. */
  show: (beat: Beat, entrance: Entrance) => number
  /** False while something on the board is still moving, whatever the clock says. */
  settled: () => boolean
  /** Waits for the viewer after every line, for somebody who wants less movement. */
  still: () => boolean
}

const PRESS_MS = 350
const LINGER_MS = 3000
const DOUBLE_TAP_MS = 450 // the second half of one belongs to the card that has gone

/** The rest of the scene if nobody presses anything. */
const length = (beats: Beat[]): number =>
  beats.reduce((sum, { ms, ask }) => sum + ms + (ask ? length(ask.answers[ask.idle]) : 0), 0)

/** Runs the script: what comes next, when, and what each press leads to. It knows nothing of the page. */
export function createProjector({ scenes, show, settled, still }: Options) {
  let queue: Beat[] = []
  let elapsed = 0
  let spent = 0
  let acting = 0

  const store = createStore<Frame>(() => ({
    scene: 0, beat: scenes[0][0], count: 0, landed: false, progress: 0, pressing: undefined, over: false,
  }))
  const set = store.setState
  const now = store.getState

  function put(beat: Beat, entrance: Entrance) {
    elapsed = 0
    acting = show(beat, entrance)
    set(({ count }) => ({ beat, count: count + 1, landed: acting === 0 && settled(), pressing: undefined }))
  }

  function open(scene: number, entrance: Entrance) {
    const [first, ...rest] = scenes[scene]
    queue = rest
    spent = 0
    set({ scene, progress: 0, over: false })
    put(first, entrance)
  }

  /** The next beat, the next scene, or the end. */
  function advance() {
    spent += Math.max(0, elapsed)
    const next = queue.shift()
    if (next) put(next, 'step')
    else if (now().scene + 1 < scenes.length) open(now().scene + 1, 'step')
    else set({ over: true, progress: 1, pressing: undefined })
  }

  function answer(given: string): boolean {
    const { beat, landed, over } = now()
    const follows = beat.ask?.answers[given]
    if (!follows || !landed || over) return false
    queue = [...follows, ...queue]
    advance()
    return true
  }

  /** What the reel does when a beat has had its time. */
  function finish() {
    const { ask } = now().beat
    if (!ask || !answer(ask.idle)) advance()
  }

  return {
    store,
    answer,
    /** The viewer is busy with the card, so it is theirs for a while longer. */
    linger() {
      elapsed = -LINGER_MS
      set({ pressing: undefined })
    },
    /** The viewer has pressed a card that is the reel's to press, which gets on with it. */
    hurry() {
      const { beat, landed, over } = now()
      if (landed && !over && !beat.ask && elapsed >= DOUBLE_TAP_MS) advance()
    },
    start: () => open(0, 'jump'),
    /** Line by line for somebody going at their own pace, and otherwise a scene at a time. */
    next() {
      const { scene, over } = now()
      if (over) return
      if (still()) finish()
      else if (scene + 1 < scenes.length) open(scene + 1, 'jump')
      else set({ over: true, progress: 1, pressing: undefined })
    },
    back: () => open(Math.max(0, now().scene - (now().over ? 0 : 1)), 'jump'),
    tick(ms: number) {
      const { beat, over, landed, progress } = now()
      if (over) return
      if (!landed) {
        acting -= ms
        if (acting <= 0 && settled()) set({ landed: true })
        return
      }
      elapsed = Math.min(beat.ms, elapsed + ms)
      const ahead = length([beat, ...queue]) - elapsed
      set({
        progress: Math.max(progress, (spent + elapsed) / (spent + elapsed + ahead)),
        pressing: !still() && beat.ms - elapsed <= PRESS_MS ? beat.presses : undefined,
      })
      if (elapsed >= beat.ms && (beat.brief || !still())) finish()
    },
  }
}

export type Projector = ReturnType<typeof createProjector>
