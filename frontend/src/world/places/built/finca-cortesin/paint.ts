import type { Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import { BUNKERS, lobed } from './golf'
import { BEDS, GREEN, LONE, LONG_HOUSE, POOL, POOL_HOUSE, ROSE_WALK, SOUTH_POOL, TABLE, TERRACE_EDGE } from './measures'

const [LAWN, FAIRWAY, ROUGH, SOIL, BANK, GRAVEL] = ['#74873f', '#789243', '#8d8650', '#4a3d2e', '#4d5a2c', '#c0a985']

/** The lawns, the course, the beds and the walks. */
export function paint(pen: Pen) {
  const random = chance(12)
  const trace = (line: readonly Spot[], close = true) => {
    pen.beginPath()
    line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    if (close) pen.closePath()
  }
  const blot = (u: number, v: number, wide: number, deep: number, colour: string, turn = 0) => {
    pen.beginPath()
    pen.ellipse(u, v, wide, deep, turn, 0, 7)
    pen.fillStyle = colour
    pen.fill()
  }
  /** A patch of grass whose edge runs out into the next. */
  const soft = (u: number, v: number, wide: number, deep: number, colour: string, edge = 0.72) => {
    pen.save()
    pen.translate(u, v)
    pen.scale(wide, deep)
    const fades = pen.createRadialGradient(0, 0, edge, 0, 0, 1)
    fades.addColorStop(0, `${colour}${edge > 0.5 ? '' : '66'}`)
    fades.addColorStop(1, `${colour}00`)
    pen.fillStyle = fades
    pen.fillRect(-1, -1, 2, 2)
    pen.restore()
  }
  const rough = pen.createRadialGradient(30, 20, 120, 30, 20, 205)
  rough.addColorStop(0, ROUGH)
  rough.addColorStop(1, 'rgba(141,138,85,0)')
  pen.fillStyle = rough
  pen.fillRect(-180, -190, 420, 420)
  // the lawns, each with a soft edge
  for (const [u, v, wide, deep] of [[78, 42, 46, 44], [60, -6, 50, 52], [4, 126, 70, 62], [30, 52, 64, 30], [-30, -44, 60, 24], [30, -62, 60, 40]] as const) soft(u, v, wide * 1.15, deep * 1.15, LAWN)
  // the fairway, and the green in its collar
  for (const [u, v, wide, deep] of [[122, -46, 40, 34], [150, -36, 42, 40], [176, -46, 46, 48], [148, -74, 44, 32], [196, -14, 40, 40]] as const) soft(u, v, wide, deep, FAIRWAY, 0.86)
  blot(GREEN[0], GREEN[1], 15, 11.5, '#748d3c', 0.3)
  blot(GREEN[0], GREEN[1], 12.6, 9.4, '#98b052', 0.3)
  for (const bunker of BUNKERS) {
    trace(lobed(bunker, 0.2))
    pen.fillStyle = '#eadfc6'
    pen.fill()
  }
  for (let i = 0; i < 150; i++) soft(-20 + random() * 200, -100 + random() * 260, 5 + random() * 11, 3 + random() * 6, random() < 0.5 ? '#6a7a37' : '#8b9149', 0.1)
  for (let i = 0; i < 3200; i++) {
    const [u, v, r] = [-120 + random() * 330, -130 + random() * 310, 0.5 + random() * 3]
    blot(u, v, r, r * 0.7, random() < 0.5 ? 'rgba(170,176,98,.07)' : 'rgba(44,70,24,.07)', random() * 3)
  }
  // the lawns have just been mown, up and down: towards the avenue beside the pool, and along the south pool
  const mown = (u0: number, v0: number, u1: number, v1: number, along: boolean, strong = 0.13) => {
    const WIDE = 1.45
    for (let i = 0, a = along ? u0 : v0; a < (along ? u1 : v1); a += WIDE, i++) {
      const fades = along ? pen.createLinearGradient(0, v0, 0, v1) : pen.createLinearGradient(u0, 0, u1, 0)
      const tone = i % 2 ? '172,188,92' : '38,62,20'
      for (const [stop, share] of [[0, 0], [0.12, 1], [0.88, 1], [1, 0]]) fades.addColorStop(stop, `rgba(${tone},${share * strong})`)
      pen.fillStyle = fades
      pen.fillRect(along ? a : u0, along ? v0 : a, along ? WIDE : u1 - u0, along ? v1 - v0 : WIDE)
    }
  }
  mown(66, -58, 112, 96, true)
  mown(-46, 84, 60, 170, false, 0.07)
  // the drive round from the north-west, and where it ends before the house
  pen.lineCap = pen.lineJoin = 'round'
  for (const [width, colour] of [[6.8, '#bcae94'], [6, GRAVEL]] as const) {
    trace([[-190, -150], [-110, -112], [-74, -78], [-40, -50], [0, -46], [30, -48], [48, -58]], false)
    pen.strokeStyle = colour
    pen.lineWidth = width
    pen.stroke()
  }
  blot(6, -45, 13, 9, GRAVEL)
  // beds
  const soil = (u0: number, v0: number, u1: number, v1: number) => {
    pen.fillStyle = SOIL
    pen.fillRect(u0, v0, u1 - u0, v1 - v0)
  }
  pen.fillStyle = BANK
  pen.fillRect(TERRACE_EDGE - 0.5, -30, POOL.u[0] - 4.5 - TERRACE_EDGE, 51)
  soil(TERRACE_EDGE - 0.5, 21, TERRACE_EDGE + 2.2, 31)
  for (const side of [-1, 1]) soil(ROSE_WALK.u + side * 2.1 - 0.9, 21, ROSE_WALK.u + side * 2.1 + 0.9, ROSE_WALK.to + 1)
  for (const [[u, v], wide, deep] of BEDS) blot(u, v, wide + 0.9, deep + 0.7, SOIL)
  // gravel about the lone olive, and the walk between the hedges of the avenue
  blot(...LONE, 3.6, 3.6, '#bda785')
  pen.fillStyle = '#b7a27e'
  pen.fillRect(88.3, -42, 2.4, 38)
  soil(SOUTH_POOL.u[0] - 3, SOUTH_POOL.v[0] - 6.2, SOUTH_POOL.u[1] + 3, SOUTH_POOL.v[0] - 4.8)
  soil(SOUTH_POOL.u[0] - 3, SOUTH_POOL.v[1] + 4.8, SOUTH_POOL.u[1] + 3, SOUTH_POOL.v[1] + 6.2)
  for (const [u, v] of [[8, 139], [-9, 142], [27, 136]]) blot(u, v, 5, 2, SOIL)
  blot(TABLE[0], TABLE[1], 4.6, 7.4, '#b9a684')
  // where walls meet the ground the sky does not reach
  for (let u = POOL_HOUSE.u[0]; u <= POOL_HOUSE.u[1]; u += 3) shade(pen, u, POOL_HOUSE.v[0] - 0.8, 2.6, 0.3)
  for (let u = LONG_HOUSE[0]; u <= LONG_HOUSE[2]; u += 3) shade(pen, u, LONG_HOUSE[3] + 0.8, 2.6, 0.3)
  for (let u = -78; u <= 39; u += 4) shade(pen, u, 78, 3, 0.2)
}
