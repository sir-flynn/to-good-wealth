// Lets tools/towns/look.mjs go close to a town in the running page.
import { _roots } from '@react-three/fiber'
import { MathUtils, type PerspectiveCamera } from 'three'
import { loan } from '../../../src/scene/camera/loan'
import { boardTowns } from '../../../src/scene/town/handle'
import { useGame } from '../../../src/net/store'

declare global { interface Window { peek: typeof peek } }

const camera = () => [..._roots.values()][0].store.getState().camera as PerspectiveCamera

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
    const plot = useGame.getState().state!.players.find((player) => player.id === id)!.holdings.find((holding) => holding.plot !== undefined)?.plot
    if (halfWay && plot !== undefined) boardTowns.raise(id, plot, 0.93)
  },
  goHome() {
    loan.lent = false
    for (const id of peek.towns()) for (let plot = 0; plot < 12; plot++) boardTowns.raise(id, plot, 1)
  },
  isNear: (id: string) => boardTowns.shown(id)?.near ?? false,
}
window.peek = peek
