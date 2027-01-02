// Lets tools/towns/look.mjs go close to a town in the running page.
import { _roots } from '@react-three/fiber'
import { MathUtils, type PerspectiveCamera } from 'three'
import { loan } from '../../../src/scene/camera/loan'
import { boardTowns } from '../../../src/scene/town/handle'
import { useGame } from '../../../src/net/store'

declare global { interface Window { peek: typeof peek } }

const camera = () => [..._roots.values()][0].store.getState().camera as PerspectiveCamera

const times: string[] = []
const ends: (() => void)[] = []
let card: WEBGL_lose_context | null = null
let stop: (() => void) | undefined
let counting = 0

const peek = {
  /** In the order of play. */
  towns: () => useGame.getState().state!.players.map(({ id }) => id),
  /** Looks at a town from the water in front of it, a little to one side. */
  goTo(id: string, halfWay: boolean) {
    const { position: [x, , z], rotation } = boardTowns.whereIs(id)!
    loan.lent = true
    const lens = camera()
    const [turn, tilt, away] = [rotation + 25 * MathUtils.DEG2RAD, 20 * MathUtils.DEG2RAD, 11]
    lens.clearViewOffset()
    lens.position.set(x + Math.sin(turn) * Math.cos(tilt) * away, Math.sin(tilt) * away, z + Math.cos(turn) * Math.cos(tilt) * away)
    lens.lookAt(x, 0.7, z)
    if (halfWay) peek.sink(id, 0.93)
  },
  /** Lowers the block of the first thing somebody owns. */
  sink(id: string, share = 0) {
    const plot = useGame.getState().state!.players.find((player) => player.id === id)!.holdings.find((holding) => holding.plot !== undefined)?.plot
    if (plot !== undefined) boardTowns.raise(id, plot, share)
  },
  goHome() {
    loan.lent = false
    for (const id of peek.towns()) for (let plot = 0; plot < 12; plot++) boardTowns.raise(id, plot, 1)
  },
  /** Notes how long it takes from now until each of the next drawings of a town is there, and what the worker took to make it. */
  timeNext(id: string) {
    const start = performance.now()
    times.length = 0
    stop?.()
    const frames = { count: 0 }
    const count = () => { frames.count++; counting = requestAnimationFrame(count) }
    cancelAnimationFrame(counting)
    counting = requestAnimationFrame(count)
    addEventListener('town-drawn', () => times.push(`drawn ${Math.round(performance.now() - start)} ms`))
    stop = boardTowns.watch((who) => { if (who === id) times.push(`shown ${Math.round(performance.now() - start)} ms, ${frames.count} pictures`) })
  },
  timed: () => times,
  /** Keeps one town as it is and has another drawn finely, until `letGo`. */
  holdOn(held: string, near: string) { ends.push(boardTowns.hold(held), boardTowns.askNear(near)) },
  letGo() { for (const end of ends.splice(0)) end() },
  shown: () => peek.towns().filter((id) => boardTowns.shown(id)),
  lose() {
    card = [..._roots.values()][0].store.getState().gl.getContext().getExtension('WEBGL_lose_context')
    card!.loseContext()
  },
  giveBack() { card!.restoreContext() },
  isNear: (id: string) => boardTowns.shown(id)?.near ?? false,
}
window.peek = peek
