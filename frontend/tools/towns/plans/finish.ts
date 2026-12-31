// Turns a sketch into the file the game reads: levels its plots, finds its shore, plants its trees, and says what is wrong with it.
import { dice } from '../../../src/scene/town/kit/dice'
import { fromLine, mix, smooth, type Spot } from '../../../src/scene/town/kit/sums'
import { BOATS, GRID, LETTERS, STEP, type PlanFile } from '../../../src/scene/town/plans/file'
import { BLOCKS, RANKS, type Rank } from '../../../src/scene/town/weights'
import { measured } from './land'
import { outline, simpler } from './outline'
import { ferryStage } from './ferry'
import { apart, away, mooring, surveyor } from './room'
import { corners, type Plot } from './rows'
import type { Sketch } from './sketch'

const [HALF_WIDE, HALF_DEEP] = [66, 50]
const cm = (metres: number) => Math.round(metres * 100)
const cms = (line: readonly Spot[]) => line.flatMap(([x, z]) => [cm(x), cm(z)])
const tenths = (radians: number) => Math.round((radians * 1800) / Math.PI)

/** Neighbours who move in as the town grows, and how many of them are there by each rank. */
const FOLK = 24
const byRank = (i: number): Rank => (i < 6 ? 'town' : i < 15 ? 'city' : 'metropolis')

type Level = Plot & { high: number; name: string }

export function finish(sketch: Sketch): { file: PlanFile; problems: string[]; covered: number } {
  const { field, ground, streets, squares = [], lawns = [] } = sketch
  const problems: string[] = []
  const level = (plot: Plot, name: string): Level => {
    if (plot.high !== undefined) return { ...plot, high: plot.high, name }
    const [c, s] = [Math.cos(plot.turn), Math.sin(plot.turn)]
    const along = [-0.35, 0, 0.35].map((u) => ground(plot.x + u * plot.wide * c + s, plot.z - u * plot.wide * s + c))
    return { ...plot, high: Math.round((along.reduce((sum, each) => sum + each, 0) / 3 + 0.12) * 20) / 20, name }
  }
  // what has to stand where it was drawn, and then the rest, each as near as may be to where it was drawn
  const survey = surveyor(sketch)
  sketch.blocks.forEach(survey.take)
  const settled = (plot: Plot, name: string, keepOff = true): Plot => {
    const smaller = (by: number) => survey.nearest({ ...plot, wide: plot.wide * by, deep: plot.deep * by }, keepOff)
    const found = smaller(1) ?? smaller(0.9) ?? smaller(0.8)
    if (!found) problems.push(`there is no room for ${name}`)
    survey.take(found ?? plot)
    return found ?? plot
  }
  const standing = Object.entries(sketch.works).flatMap(([name, work]) => ('plot' in work ? [level(settled(work.plot, name, false), name)] : []))
  // the stalls of a square are kept clear of whatever else comes to stand on it
  sketch.stalls?.forEach(([x, z]) => survey.take({ x, z: z + 1.4, turn: 0, wide: 3.6, deep: 2.8, bow: 0 }))
  const landmark = level(settled(sketch.landmark, 'landmark', false), 'landmark')
  const office = level(settled({ x: sketch.flag[0] - 5, z: sketch.flag[1] - 1, turn: 0, wide: 6.4, deep: 5.4, bow: 0 }, 'travel office', false), 'travel office')
  const home = level(settled(sketch.home, 'home'), 'home')
  const old = sketch.old.map((each, i) => level(settled(each, `old ${i}`), `old ${i}`))
  const [hx, hz] = [sketch.blocks.reduce((sum, { x }) => sum + x, 0) / sketch.blocks.length, sketch.blocks.reduce((sum, { z }) => sum + z, 0) / sketch.blocks.length]
  const blocks = sketch.blocks.map((each, i) => level(each, `block ${i}`))
  const folk = survey.fill(sketch.folk ?? FOLK, sketch.seed)
    .sort((a, b) => Math.hypot(a.x - hx, (a.z - hz) * 1.2) - Math.hypot(b.x - hx, (b.z - hz) * 1.2))
    .map((plot, i) => ({ plot: level(plot, `folk ${i}`), from: byRank(i) }))
  const boats = sketch.boats.reduce<typeof sketch.boats>((afloat, each) => {
    const found = mooring(each, field, afloat, sketch.piers ?? [])
    if (!found) problems.push(`a ${each.kind} boat has nowhere to float at ${each.at.map(Math.round).join()}`)
    return found ? [...afloat, found] : afloat
  }, [])
  const plots = [...blocks, ...folk.map(({ plot }) => plot), home, office, ...old, landmark, ...standing]
  const edges = plots.map((each) => corners(each))
  const ferry = ferryStage({ field, boats, piers: sketch.piers ?? [], plots: edges, lines: Object.values(sketch.works).flatMap((work) => ('line' in work ? [work.line] : [])), flag: sketch.flag })
  if (ferry) boats.push(ferry.boat)
  else problems.push('a ferry has nowhere to land')
  const piers = [...(sketch.piers ?? []), ...(ferry ? [ferry.pier] : [])]

  // the land meets every plot at its own height
  const levelled = (x: number, z: number) => {
    let high = ground(x, z)
    plots.forEach((each, i) => {
      if (Math.abs(x - each.x) > 34 || Math.abs(z - each.z) > 34) return
      const d = away(edges[i], x, z)
      if (d < 3.5) high = mix(each.high - 0.06, high, smooth(0.6, 3.5, d))
    })
    return Math.max(0.1, high)
  }
  const [across, down] = [HALF_WIDE + 1, HALF_DEEP + 1]
  let all = ''
  const heights = new Float32Array(across * down)
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      const steps = Math.round(levelled(i * GRID - HALF_WIDE, j * GRID - HALF_DEEP) / STEP)
      heights[j * across + i] = steps * STEP
      all += LETTERS[Math.floor(steps / 48)] + LETTERS[steps % 48]
    }
  }
  const footOf = (each: Level, edge: Spot[]) => {
    let low = each.high
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % 4]
      for (let t = 0; t < 1; t += 0.1) {
        const [x, z] = [mix(a[0], b[0], t), mix(a[1], b[1], t)]
        for (const [u, v] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) low = Math.min(low, field(x + u, z + v) > 0 ? ground(x + u, z + v) : 0)
      }
    })
    return Math.max(0.3, each.high - low + 0.3)
  }
  const lot = (each: Level) => [cm(each.x), cm(each.z), tenths(each.turn), cm(each.wide), cm(each.deep), cm(each.high), cm(footOf(each, corners(each))), cm(each.bow)]

  // ---------- what is wrong
  plots.forEach((each, i) => {
    for (const [x, z] of corners(each, -0.2)) if (field(x, z) < 0.6) problems.push(`${each.name} hangs over the water at ${x.toFixed(0)}, ${z.toFixed(0)}`)
    plots.slice(i + 1).forEach((other, k) => {
      if (apart(edges[i], edges[i + 1 + k])) return
      problems.push(`${each.name} overlaps ${other.name}`)
    })
    for (const [n, { line, wide }] of streets.entries()) {
      const way = measured(line)
      for (let s = 0; s <= way.long; s += 1.5) {
        const p = way.point(s)
        if (away(corners(each, -0.7), p.x, p.z) < wide / 2 - 0.3) { problems.push(`street ${n} runs into ${each.name}`); break }
      }
    }
  })
  if (blocks.length !== BLOCKS) problems.push(`there are ${blocks.length} blocks`)

  // ---------- lamps along the streets, and trees where there is room
  const r = dice(sketch.seed)
  const free = (x: number, z: number) => edges.reduce((least, edge) => Math.min(least, away(edge, x, z)), 99)
  const lamps = (sketch.lamps ?? []).flatMap(({ at: [x, z], from }) => [cm(x), cm(z), RANKS.indexOf(from)])
  for (const { line, wide, kind, from } of streets) {
    if (kind !== 'street') continue
    const way = measured(line)
    for (let s = 3.5, i = 0; s < way.long - 1; s += 10.5, i++) {
      const p = way.point(s)
      for (const side of i % 2 ? [1, -1] : [-1, 1]) {
        const [x, z] = [p.x + p.tz * side * (wide / 2 - 0.25), p.z - p.tx * side * (wide / 2 - 0.25)]
        if (field(x, z) < 0.7 || free(x, z) < 0.35 || streets.some((o) => o.line !== line && fromLine(o.line, x, z) < o.wide / 2)) continue
        lamps.push(cm(x), cm(z), Math.max(RANKS.indexOf(from), i % 2 ? 1 : 0))
        break
      }
    }
  }
  const lines = Object.values(sketch.works).flatMap((work) => ('line' in work ? [work] : []))
  const trees: { x: number; z: number; room: number }[] = []
  for (let tries = 0; tries < 5000 && trees.length < (sketch.trees ?? 84); tries++) {
    const [x, z] = [r.between(-60, 60), r.between(-45, 44)]
    const want = z > 12 ? r.between(0.9, 1.9) : r.between(1, 3.4)
    const shore = field(x, z) - (sketch.stone(x, z) > -5 ? 5 : 1.6)
    if (shore < 0.8 || trees.some((each) => Math.hypot(each.x - x, each.z - z) - each.room * 0.8 < 0.8)) continue
    const room = Math.min(
      want, shore, free(x, z) - 0.5,
      ...streets.map((each) => fromLine(each.line, x, z) - each.wide / 2 - 0.3),
      ...lines.map((each) => fromLine(each.line, x, z) - each.wide / 2 - 0.6),
      ...squares.map(({ edge }) => away(edge, x, z) - 0.4), ...(sketch.open ?? []).map((edge) => away(edge, x, z)),
      ...trees.map((each) => Math.hypot(each.x - x, each.z - z) - each.room * 0.8),
    )
    if (room > 0.8) trees.push({ x, z, room })
  }

  const shores = outline(field).map((loop) => {
    const line = simpler(loop, 0.14)
    return { line: cms(line), stone: line.map(([x, z]) => (sketch.stone(x, z) > 0 ? '1' : '0')).join('') }
  })
  const land = (() => { let sum = 0; for (let x = -HALF_WIDE; x < HALF_WIDE; x += 1) for (let z = -HALF_DEEP; z < HALF_DEEP; z += 1) if (field(x, z) > 0) sum++; return sum })()
  const covered = [...blocks, ...folk.map(({ plot }) => plot)].reduce((sum, { wide, deep }) => sum + wide * deep, 0) / land

  return {
    problems, covered,
    file: {
      character: sketch.character, name: sketch.name, shores,
      heights: { across, down, left: cm(-HALF_WIDE), back: cm(-HALF_DEEP), all },
      streets: streets.map(({ line, wide, kind, from }) => ({ line: cms(simpler([...line], 0.05, 9).concat([line[line.length - 1]])), wide: cm(wide), kind, from: RANKS.indexOf(from) })),
      squares: squares.map(({ edge, from }) => ({ edge: cms(edge), from: RANKS.indexOf(from) })),
      lawns: lawns.map(cms),
      blocks: blocks.map(lot), folk: folk.map(({ plot, from }) => [...lot(plot), RANKS.indexOf(from)]),
      home: lot(home), office: lot(office), old: old.map(lot), landmark: lot(landmark),
      works: Object.fromEntries(Object.entries(sketch.works).map(([name, work]) => {
        if ('plot' in work) {
          const [x, z, turn, wide, deep, high, foot] = lot(standing.find((each) => each.name === name)!)
          return [name, { line: [x, z], is: [turn, wide, deep, high, foot] }]
        }
        const high = work.high ?? Math.max(...work.line.map(([x, z]) => (field(x, z) > 0 ? ground(x, z) : 0)))
        return [name, { line: cms(work.line), is: [0, cm(work.wide), 0, cm(high), 150] }]
      })),
      lamps, trees: trees.flatMap(({ x, z, room }) => [cm(x), cm(z), cm(room)]),
      boats: boats.map(({ kind, at, turn, from }) => [BOATS.indexOf(kind), cm(at[0]), cm(at[1]), tenths(turn), RANKS.indexOf(from)]),
      piers: piers.map(({ a, b, from }) => [...cms([a, b]), RANKS.indexOf(from)]),
      bridges: (sketch.bridges ?? []).map(({ a, b, from }) => [...cms([a, b]), RANKS.indexOf(from)]),
      flag: cms([sketch.flag]), stalls: cms(sketch.stalls ?? []),
    },
  }
}

