import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { WebGLRenderer } from 'three'
import { timesForgotten, whenForgotten } from '../../settings/fewerDots'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import type { BoardSide, Outing } from '../../world'
import type { DetailName } from '../../world/places/detail'
import type { Detail } from '../../world/maps/pack'
import { boardGlobe, type GlobeParts } from '../globe/boardGlobe'
import { giveWay } from '../pace/backlog'
import { holdJudgement } from '../pace/FrameTimes'
import { useDots } from '../stage/thrift'
import { freeMaps, theWorld } from './theWorld'

/** A place is kept this long after it was last wanted, so that going again is quick, and then the graphics card has its room back. */
const KEPT_MS = 120_000

interface Level { maps: Detail; place: DetailName; /** Where it has its dots from. */ dots: DetailName }
interface Kept { id: string; dots: DetailName; parts: GlobeParts; stop: AbortController; made: Promise<Outing>; outing: Outing | null }

/** Makes places ready, one at a time, and keeps the last for a while. */
class Outings {
  private kept: Kept | null = null
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(private readonly gl: WebGLRenderer, private readonly boardSide: () => BoardSide | null, private readonly now: () => Level) {}

  private world() { return theWorld(this.gl, this.now().maps) }

  /** One that was made before places became plainer will do for as long as it is there. */
  private fits({ id, dots, parts }: Kept, wanted: string) {
    return id === wanted && dots === this.now().dots && parts === boardGlobe.parts
  }

  /** The place, if it can be set off for in the very next picture: made for this level and this globe, and at hand. */
  atHand(id: string): Outing | null {
    const { kept } = this
    return kept?.outing?.awake() && this.fits(kept, id) ? kept.outing : null
  }

  /** The same for somebody who sets off now, so that it is not let go of while they are there. */
  take(id: string): Outing | null {
    const outing = this.atHand(id)
    if (outing) clearTimeout(this.timer)
    return outing
  }

  /** The place, as soon as it can be drawn. It is not made twice for the same level and the same globe. */
  get(id: string): Promise<Outing> {
    clearTimeout(this.timer)
    const { parts } = boardGlobe
    const board = this.boardSide()
    if (!parts || !board) return Promise.reject(new Error('There is no globe to go through'))
    const now = this.kept
    if (now && this.fits(now, id)) return now.made.then(async outing => {
      if (!outing.awake()) await (await this.world()).wake(outing, { board, signal: now.stop.signal })
      return outing
    })
    this.putAway()
    const stop = new AbortController()
    const { signal } = stop
    const { place: level, dots } = this.now()
    const takeBack = giveWay(this.gl)
    const judgeAgain = holdJudgement() // heavy for a while, which says nothing of how the machine copes with the board
    const made = this.world().then(world => {
      world.maps.trim(0, [id]) // the last place has gone, and its maps with it, but for those the two share
      return world.prepare(id, { board, detail: level, dots, signal })
    }).then(outing => {
      if (signal.aborted) {
        outing.dispose()
        signal.throwIfAborted()
      }
      mine.outing = outing
      return outing
    }).finally(() => {
      judgeAgain()
      takeBack()
    })
    const mine: Kept = { id, dots, parts, stop, made, outing: null }
    this.kept = mine
    made.catch(() => { if (this.kept === mine) this.kept = null }) // whoever asks next tries again
    return made
  }

  /** Nobody is there, on the way or waiting. What is only half made is given up at once, so that the board has the machine to itself. */
  readonly leave = () => {
    if (this.kept && !this.kept.outing) this.putAway()
    clearTimeout(this.timer)
    this.timer = setTimeout(this.drop, KEPT_MS)
  }

  /** Lets go of the place and of its maps at once. */
  readonly drop = () => {
    this.putAway()
    freeMaps()
  }

  private putAway() {
    clearTimeout(this.timer)
    const old = this.kept
    this.kept = null
    if (!old) return
    old.stop.abort(new Error('Nobody is going there any more'))
    old.outing?.dispose()
  }
}

/**
 * A card that has had to let go of dots at the board would fall behind in a place, where there is more to draw and nothing to wait for. So where the level
 * is left to the page, places are as rich as on a phone from then on, and no less sharp.
 */
function useLevel(): Level {
  const { maps, place } = useQuality()
  const behind = useDots(s => s.kept < 1)
  const auto = useSettings(s => s.quality === 'auto')
  const asked = useSyncExternalStore(whenForgotten, timesForgotten)
  const plain = useRef({ asked, is: false })
  plain.current = { asked, is: auto && ((plain.current.is && plain.current.asked === asked) || behind) } // and it stays so until the player chooses a level, as nothing has changed but the work
  return { maps, dots: place, place: plain.current.is && place !== 'low' ? 'phone' : place }
}

/** The same for as long as the canvas is, whatever level is chosen meanwhile: a place made for another is made again when it is next wanted. */
export function useOuting(boardSide: () => BoardSide | null): Outings {
  const gl = useThree(s => s.gl)
  const level = useLevel()
  const latest = useRef(level)
  latest.current = level
  const outings = useMemo(() => new Outings(gl, boardSide, () => latest.current), [gl, boardSide])
  useEffect(() => outings.drop, [outings])
  return outings
}
