import type { Kit } from '../../kit/building/Kit'
import { FOOT, HARL, LOW_DECK, LOW_EAVE, LOW_FIRST, LOW_GROUND, LOW_NORTH_EAST, LOW_NORTH_WEST, side, spread, under } from './measures'
import { type Below, mansard } from './roofs'
import { bay, lowWall, pipe } from './walls'

const plainOnes = (places: readonly number[]) => places.map((place) => [place] as const)
/** Some of a row with an arched head. */
const some = (places: readonly number[], arched: (i: number) => boolean): Below[] => places.map((place, i) => [place, arched(i) ? 'arch' : 'flat'])
const PIPE_TOP = 9

/** The lower wings to the north-west and the north-east. */
export function lowWings(k: Kit) {
  northWest(k)
  northEast(k)
}

function northWest(k: Kit) {
  const W = (i: number) => side(LOW_NORTH_WEST, i)
  const south = spread(-32.6, -7.2, 8)
  lowWall(k, W(0), spread(-43, -8, 10), { below: plainOnes(spread(-41, -10, 8)), above: plainOnes(spread(-39, -12, 5)) })
  lowWall(k, W(2), south, { skip: [south[4]], below: some(south, (i) => i === 3 || i === 5), above: plainOnes([-29, -21.6, -14.6, -8.6]) })
  bay(k, W(2), south[4], [2.0, 1.2, 1.05], FOOT, 5.0, [{ ...LOW_GROUND, w: 1.5, sw: 0.85 }], { parapet: 0.6 })
  pipe(k, W(2), -6.3, 0, PIPE_TOP)
  k.front('harl', W(3), FOOT, under(LOW_EAVE), [], HARL)
  lowWall(k, W(4), [-43.4, -36.2], { below: [[-39.8, 'arch', 2.7, 3]] })
  bay(k, W(4), -39.8, [2.5, 1.5, 1.15], FOOT, under(LOW_EAVE), [LOW_GROUND, LOW_FIRST].map((row) => ({ ...row, w: 0.98, front: 2, sw: 0.85 })), { cornice: LOW_EAVE })
  lowWall(k, W(5), [5, 9, 13], { below: [[9]] })
  k.cornice(LOW_NORTH_WEST, LOW_EAVE, { skip: [1] })
  mansard(k, LOW_NORTH_WEST, LOW_EAVE, LOW_DECK, 3.25)
}

function northEast(k: Kit) {
  const W = (i: number) => side(LOW_NORTH_EAST, i)
  const [west, east] = [spread(24, 0, 7), spread(0, 39, 11)]
  lowWall(k, W(0), [81, 85, 89], { below: plainOnes([81, 85, 89]), above: plainOnes([83, 87]) })
  lowWall(k, W(1), west, { below: plainOnes(west), above: plainOnes([20, 12, 4]) })
  lowWall(k, W(2), [94.5, 98.9, 103.3], { below: plainOnes([96.6, 101.2]) })
  lowWall(k, W(3), east, { below: some(east, (i) => i % 4 === 2), above: plainOnes(spread(4, 35, 6)) })
  lowWall(k, W(4), [80.2, 83.8, 92.4, 96, 99.6, 103.2], {
    below: [[80.2], [83.8], [88.2, 'arch'], [92.6], [96.4], [100.4, 'arch']], above: plainOnes([80.6, 84, 92.8, 97.4]),
  })
  bay(k, W(4), 88.2, [2.5, 1.45, 1.25], FOOT, under(LOW_EAVE), [LOW_GROUND, LOW_FIRST].map((row) => ({ ...row, w: 1.75, sw: 0.95 })), { cornice: LOW_EAVE })
  for (const c of [78, 85.5]) pipe(k, W(4), c, 0, PIPE_TOP)
  k.cornice(LOW_NORTH_EAST, LOW_EAVE, { skip: [5, 0, 1] })
  mansard(k, LOW_NORTH_EAST, LOW_EAVE, LOW_DECK, 3.25)
}
