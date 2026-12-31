import { Group, Vector3 } from 'three'
import { blockOf, type Change, type TownNews } from '../changes'
import { Beacon } from './Beacon'
import { grounds, type Piece } from './grounds'
import { riseAt } from './rise'

/** Two people may buy something at once, and each has a light of their own. */
const BEACONS = 2
/** The light comes from well above anything that stands. */
const HIGH = 14
/** A town that has not been drawn anew by now is a slow one, and what has changed there is simply there when it is. */
const PATIENCE = 3
/** Whatever holds it up, news is shown or given up within this long. */
const LONGEST_WAIT = 10

/** Seconds after which a light that found none free is not worth beginning. */
const LATE = 0.3

interface Show {
  news: TownNews
  still: boolean
  /** What is going on now, and what is to follow. What leaves holds back the drawing that everything else waits for, so it goes first. */
  changes: readonly Change[]
  next: readonly Change[]
  /** Seconds from the start of the news to the start of these. */
  from: number
  /** Some of it has been seen, so the rest waits for the drawing alone. */
  begun: boolean
  pieces: Map<Change, Piece>
  /** Seconds since these began, or null while they wait. */
  at: number | null
  waited: number
  /** Of that, how long only the drawing was missing. */
  late: number
  lit: Map<Change, Beacon>
}

const leaves = ({ how }: Change) => how === 'leaves'
const startOf = (changes: readonly Change[]) => Math.min(...changes.map(({ wait }) => wait))

const middle = new Vector3()

/** Shows what happens in the towns: the light falls, and the building under it goes up. Each town has one show at a time. */
export class Shows {
  readonly group = new Group()
  private readonly beacons: Beacon[]
  private shows: Show[] = []

  constructor(bloom: boolean) {
    this.beacons = Array.from({ length: BEACONS }, () => new Beacon(bloom))
    this.group.add(...this.beacons.map(({ group }) => group))
  }

  get playing() { return this.shows.length > 0 }

  /** `still` is for somebody who has asked for less motion: everything is simply there, with a light that comes and goes where it stands. */
  add(news: TownNews, still: boolean) {
    this.finish(({ news: { playerId } }) => playerId === news.playerId) // what was going on there is done with
    const { changes } = news
    const parts = !still && changes.some(leaves) ? [changes.filter(leaves), changes.filter((change) => !leaves(change))] : [changes, []]
    const [first, next] = parts
    const pieces = still ? new Map<Change, Piece>() : this.piecesOf(news, first)
    if (!pieces.size && !changes.some(({ beacon }) => beacon)) return
    this.shows.push({ news, still, changes: first, next, from: next.length ? startOf(first) : 0, begun: false, pieces, at: null, waited: 0, late: 0, lit: new Map() })
  }

  /** `mayBegin` says of a town whether anything still comes first, such as dice or a camera on its way there. */
  advance(delta: number, mayBegin: (playerId: string) => boolean) {
    for (const show of [...this.shows]) {
      if (show.at === null) this.wait(show, delta, mayBegin)
      else show.at += delta
      if (show.at !== null) this.draw(show, show.at)
    }
  }

  /** Ends what goes on in the towns of whoever is not here any more. */
  keep(playerIds: readonly string[]) { this.finish(({ news }) => !playerIds.includes(news.playerId)) }

  /** Everything is at once as it is in the game. */
  clear() { this.finish(() => true) }

  dispose() {
    this.clear()
    for (const beacon of this.beacons) beacon.dispose()
  }

  private piecesOf({ playerId, owned }: TownNews, changes: readonly Change[]) {
    const pieces = new Map<Change, Piece>()
    for (const change of changes) {
      const { block, how } = change
      if (block === null || how === 'changes' || how === 'stays') continue
      const piece = grounds.current?.piece(playerId, block, how, owned.filter(({ plot }) => blockOf(plot) === block))
      if (!piece) continue
      piece.show(riseAt(how, 0))
      pieces.set(change, piece)
    }
    return pieces
  }

  private wait(show: Show, delta: number, mayBegin: (playerId: string) => boolean) {
    show.waited += delta
    if (!show.begun && !mayBegin(show.news.playerId) && show.waited < LONGEST_WAIT) return
    if ([...show.pieces.values()].every((piece) => piece.ready())) {
      show.at = 0
      return
    }
    show.late += delta
    if (show.late > PATIENCE || show.waited > LONGEST_WAIT + PATIENCE) this.finish((each) => each === show)
  }

  private draw(show: Show, at: number) {
    const { changes, from, still, pieces, lit } = show
    let going = false
    for (const change of changes) {
      const since = still ? at : at - (change.wait - from)
      if (change.beacon && since >= 0 && since < LATE && !lit.has(change)) this.light(show, change)
      const beacon = lit.get(change)
      beacon?.show(since, still)
      const share = since / change.seconds
      const piece = pieces.get(change)
      if (piece && share >= 1 && !show.next.length) {
        piece.release()
        pieces.delete(change)
      } else piece?.show(riseAt(change.how, share), beacon?.light)
      going ||= share < 1 || Boolean(beacon?.group.visible)
    }
    if (going) return
    if (show.next.length) this.goOn(show)
    else this.finish((each) => each === show)
  }

  /** What has left has gone, so the town may be drawn as it is now. What comes is asked for first, or it would be seen there before its time. */
  private goOn(show: Show) {
    const { news, next, pieces } = show
    Object.assign(show, { changes: next, next: [], from: startOf(next), begun: true, pieces: this.piecesOf(news, next), at: null, waited: 0, late: 0 })
    for (const piece of pieces.values()) piece.release()
  }

  private light({ news: { playerId }, lit }: Show, change: Change) {
    const block = change.block === null ? null : grounds.current?.block(playerId, change.block)
    const taken = new Set(this.shows.flatMap((show) => [...show.lit.values()]).filter(({ group }) => group.visible))
    const beacon = this.beacons.find((each) => !taken.has(each))
    if (!block || !beacon) return
    const { at, turn, deep, wide } = block
    beacon.aim(middle.set(at.x - Math.sin(turn) * (deep / 2), at.y, at.z - Math.cos(turn) * (deep / 2)), Math.max(wide, deep) * 0.75, HIGH)
    lit.set(change, beacon)
  }

  private finish(which: (show: Show) => boolean) {
    const done = this.shows.filter(which)
    this.shows = this.shows.filter((show) => !done.includes(show))
    for (const { pieces, lit } of done) {
      for (const piece of pieces.values()) piece.release()
      for (const beacon of lit.values()) beacon.show(-1)
    }
  }
}
