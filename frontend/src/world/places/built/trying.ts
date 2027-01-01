import { InstancedMesh, Line3, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, ShaderLib, Texture, Vector2, Vector3 } from 'three'
import { afterAll, describe, expect, it } from 'vitest'
import { Looker } from '../../journey/hand'
import { plotPath, sightOf } from '../../journey/path'
import type { Site } from '../../maps/site'
import { DETAILS, type DetailName } from '../detail'
import { createFinishes } from '../kit/finishes'
import type { NearMap } from '../kit/finishes/earth'
import { WASHES } from '../kit/finishes/rich'
import { wholeNumbers } from '../kit/land/survey'
import { type Model, type Part, trianglesOf } from '../kit/parts'
import { type Crown, inTheWay, isFree, type Lens } from '../light/sight'
import { bytesOf, LARGEST, MOST } from '../plain/fixtures'
import { base64 } from '../plain/level'
import { makingOf } from '../plain/making'
import { TOLD } from '../plain/told'
import * as starterCountry from '../starter/country'
import * as homeCountry from '../starter/homeCountry'
import * as starterMade from '../starter/making'
import * as starterShown from '../starter/shown'
import { aboutBuilt } from './about'
import { countryOf, countryIds } from './countries'
import { mapLike } from './homes'
import type { Country, Made, Shown } from './kind'
import { madeIds, madeOf } from './made'
import { builtIds, shownOf } from './shown'
import { standIn } from './standIn'
import { BOARD, SEAT, wayIn } from './wayIn'

// What every place built by hand has to pass. There will be thirty of them, each built once at each level on its stand-in and once on a full
// pack, so they are dealt over several files, which run side by side. PLACE=top-table npx vitest run src/world/places/built tries one alone.

/** The house to begin from, as a place of the game and as somebody's home. */
const STARTERS: Record<string, { id: string; country: Country }> = { starter: { id: 'town-hall', country: starterCountry.country }, 'starter as a home': { id: 'starbonne', country: homeCountry.country } }
/** Every folder, whichever of its files it has, so that a missing one is missed. */
const folders = [...new Set([...builtIds, ...madeIds, ...countryIds])].sort()
const only = import.meta.env.PLACE as string | undefined
const all = [...Object.keys(STARTERS), ...folders].filter((each) => !only || each === only)
/** Every file of every folder, as it is written. */
const written = import.meta.glob<string>('./*/**/*.ts', { query: '?raw', import: 'default', eager: true })

/** Metres before the lens that stay free when somebody turns it, or a third of the way to a place that is itself as near. */
const NEAREST = 9
/** How near to where somebody arrives a wall may be. */
const BESIDE = 3
const names = Object.keys(DETAILS) as DetailName[]
const map = (half: number): NearMap => ({ look: new Texture(), lie: new Texture(), half, steep: 1, about: { x: 0, z: 0, step: [1, 0, 0, 1] } })

/** Whatever in a model has a number that is none, by its name. */
const broken = ({ shapes, parts }: Model) => [
  ...Object.entries(shapes).filter(([, { attributes }]) => Object.values(attributes).some(({ array }) => !array.every(Number.isFinite))).map(([key]) => key),
  ...parts.filter(({ crowd, ball }) => !(crowd?.matrices.every(Number.isFinite) ?? true) || !(crowd?.colours?.every(Number.isFinite) ?? true) || !ball.every(Number.isFinite)).map(({ name }) => name),
]
/** Land such as no place was built for, but that a true pack may have: with all the houses, trees and water of its own. */
const ODD: Record<string, (country: Country) => Site> = {
  'the edge of a cliff': (country) => standIn({ ...country, height: (x, z) => (country.height?.(x, z) ?? 0) - (x + z * 0.3 > 22 ? 180 : 0) }),
  'a flat of one height, with no sea': ({ sea: _, ...country }) => standIn({ ...country, height: () => 12 }),
  'land with a hole that nobody has surveyed': (country) => {
    const site = standIn(country)
    const heights = wholeNumbers(site.h)
    site.cz.forEach((z, j) => site.cx.forEach((x, i) => { if (Math.hypot(x - 70, z + 30) < 60) heights[j * site.cx.length + i] = -32768 })) // as a survey says nothing
    return { ...site, h: base64(heights) }
  },
}

/** What is left standing where somebody looks from: every crowd of leaves without the trees that give way. */
function crownsOf(model: Model, turn: number): Map<Part, Crown[]> {
  const [frame, each, at] = [new Matrix4(), new Matrix4(), new Vector3()]
  return new Map(model.parts.filter(({ finish, crowd }) => finish === 'leaves' && crowd).map((part) => [part, Array.from({ length: part.crowd!.count }, (_, i) => {
    frame.fromArray(part.crowd!.matrices, i * 16)
    if (part.frame === 'building') frame.premultiply(each.makeRotationY(turn))
    const { elements: e } = frame
    at.setFromMatrixPosition(frame)
    return { x: at.x, y: at.y, z: at.z, high: Math.hypot(e[4], e[5], e[6]), wide: Math.hypot(e[0], e[1], e[2]) }
  })]))
}

/** Whether anything built stands on the straight way between two points, and what. Water that is thrown up does not count, nor the trees that `gone` names. */
function between(model: Model, turn: number, from: Vector3, to: Vector3, gone: (part: Part, i: number) => boolean = () => false): string | null {
  const [way, a, b, c, m, n] = Array.from({ length: 6 }, () => new Vector3())
  way.copy(to).sub(from)
  const near = new Line3()
  const building = new Matrix4().makeRotationY(turn)
  const [frame, each] = [new Matrix4(), new Matrix4()]
  for (const part of model.parts) {
    if (['jet', 'lampGlow', 'lampLight', 'earth'].includes(part.finish)) continue
    const { attributes: { position: { array } }, index } = model.shapes[part.shape]
    const mesh = part.crowd && new InstancedMesh(undefined, undefined, 0)
    if (mesh && part.crowd) mesh.instanceMatrix.array = part.crowd.matrices
    const { ball } = model.shapes[part.shape]
    for (let i = 0; i < (part.crowd?.count ?? 1); i++) {
      if (part.finish === 'leaves' && gone(part, i)) continue
      frame.copy(part.frame === 'building' ? building : each.identity())
      if (part.crowd) frame.multiply(each.fromArray(part.crowd.matrices, i * 16))
      // most of a place is nowhere near the way
      m.set(ball[0], ball[1], ball[2]).applyMatrix4(frame)
      near.set(from, to).closestPointToPoint(m, true, a)
      if (a.distanceTo(m) > ball[3] * frame.getMaxScaleOnAxis() + 0.1) continue
      const corners = index?.length ?? array.length / 3
      for (let k = 0; k < corners; k += 3) {
        const [p, q, r] = [0, 1, 2].map((j) => (index ? index[k + j] : k + j) * 3)
        a.fromArray(array, p).applyMatrix4(frame)
        b.fromArray(array, q).applyMatrix4(frame).sub(a)
        c.fromArray(array, r).applyMatrix4(frame).sub(a)
        m.crossVectors(way, c)
        const det = b.dot(m)
        if (Math.abs(det) < 1e-9) continue
        a.subVectors(from, a)
        const u = a.dot(m) / det
        n.crossVectors(a, b)
        const v = way.dot(n) / det
        const t = c.dot(n) / det
        if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1) return `${part.name}, ${Math.round(t * way.length())} m from the camera`
      }
    }
  }
  return null
}

const load = async (folder: string): Promise<[Made | null, Shown | null, Country | null]> => (folder in STARTERS ? [starterMade.made, starterShown.shown, STARTERS[folder].country] : Promise.all([madeOf(folder), shownOf(folder), countryIds.includes(folder) ? countryOf(folder) : null]))

async function prepare(folder: string) {
  const id = STARTERS[folder]?.id ?? folder
  const [made, shown, country] = await load(folder)
  const site = standIn(country ?? {})
  const making = made && makingOf(id, site, { width: 60 }, undefined, made)
  const full = made && makingOf(id, LARGEST, { width: 60 }, undefined, made)
  const models = new Map<string, Model>()
  const build = (level: DetailName, on: 'its stand-in' | 'a full pack' = 'its stand-in') => {
    const key = `${level} ${on}`
    const model = models.get(key) ?? (on === 'a full pack' ? full!.build(LARGEST, DETAILS[level]) : making!.build(site, DETAILS[level]))
    models.set(key, model)
    return model
  }
  return { id, made: made!, shown: shown!, country, site, making: making!, build }
}

/** One of `of` shares of the places, the first being 0. */
export function tryPlaces(share: number, of: number) {
  const mine = all.filter((_, i) => i % of === share)
  it('has no more than its share of them', () => expect(mine.length).toBeLessThanOrEqual(Math.ceil(all.length / of)))
  // a whole place is built many times over here, on machines that may be busy
  if (mine.length) describe.each(mine)('%s, built by hand', { timeout: 60_000 }, (folder) => {
    let once: ReturnType<typeof prepare> | undefined
    /** Each level is built once, by whichever test asks first. */
    const whole = () => (once ??= prepare(folder))
    afterAll(() => { once = undefined }) // thirty of them would fill the memory

    it('is a place of the game, with all its files, and stands the same way in each', async () => {
      const [made, shown, country] = await load(folder)
      expect({ 'making.ts': Boolean(made), 'shown.ts': Boolean(shown), 'country.ts': Boolean(country) }).toEqual({ 'making.ts': true, 'shown.ts': true, 'country.ts': true })
      expect(TOLD).toHaveProperty((await whole()).id)
      expect(shown!.turn ?? 0).toBe(made!.turn ?? 0)
      expect(shown!.washes?.length ?? 0).toBeLessThanOrEqual(WASHES)
      expect(shown!.pools?.length ?? 0).toBeLessThanOrEqual(DETAILS.ultra.pools)
      for (const view of [...Object.keys(shown!.views), ...Object.keys(shown!.upright ?? {})]) expect(view).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/i)
      for (const view of Object.keys(shown!.upright ?? {})) expect(shown!.views).toHaveProperty(view)
    })

    it('tells nothing of the true land where somebody lives', async () => {
      const { id, country } = await whole()
      if (!TOLD[id].home) return
      const files = Object.entries(written).filter(([file]) => file.startsWith(`./${folder}/`)).map(([, text]) => text)
      expect(mapLike(country!, files)).toEqual([])
    })

    it.each(names.flatMap((level) => (['its stand-in', 'a full pack'] as const).map((on) => [level, on] as const)))('asks no more of the card than a place may, at %s on %s', async (level, on) => {
      const model = (await whole()).build(level, on)
      const [triangles, megabytes] = MOST[level]
      expect(trianglesOf(model)).toBeLessThan(triangles)
      expect(bytesOf(model) / 1e6).toBeLessThan(megabytes)
      expect(broken(model)).toEqual([])
    })

    it.each(Object.keys(ODD))('is built whole on %s', async (land) => {
      const { id, made, country, shown } = await whole()
      const site = ODD[land](country ?? {})
      const making = makingOf(id, site, { width: 60 }, undefined, made)!
      expect(broken(making.build(site, DETAILS.medium))).toEqual([])
      const about = aboutBuilt(id, shown, making.stood!)
      for (const [name, { eye, at }] of Object.entries(about.views)) expect([...eye.toArray(), ...at.toArray()].every(Number.isFinite), name).toBe(true)
      for (const spot of [0, 40, 900]) expect(Number.isFinite(about.groundOf(site)(spot, -spot))).toBe(true)
    })

    it('names finishes that there are, at every level', async () => {
      const { build, shown } = await whole()
      const square = { x: 0, z: 0, span: 1 }
      const finishes = createFinishes(new Texture(), [map(50_000), map(12_500), map(3_125)], { near: new Texture(), far: new Texture(), nearSquare: square, farSquare: square, middle: [0, 0] }, { finishes: shown.finishes })
      for (const level of names) for (const { finish, name } of build(level).parts) expect(() => finishes.of(finish), `${name} at ${level}`).not.toThrow()
    })

    it('has shaders that go together with what each level adds to them', async () => {
      const { build, shown } = await whole()
      const square = { x: 0, z: 0, span: 1 }
      const corners = { shade: { value: null }, size: { value: new Vector2() } }
      for (const open of [true, false]) {
        const finishes = createFinishes(new Texture(), [map(50_000), map(12_500), map(3_125)], { near: new Texture(), far: new Texture(), nearSquare: square, farSquare: square, middle: [0, 0] }, { finishes: shown.finishes, open, rich: { washes: shown.washes ?? [], corners: open ? null : corners } })
        for (const { finish } of build(open ? 'low' : 'ultra').parts) {
          const material = finishes.of(finish)
          const from = material instanceof MeshStandardMaterial ? ShaderLib.standard : material instanceof MeshBasicMaterial ? ShaderLib.basic : null
          if (from) expect(() => material.onBeforeCompile({ uniforms: {}, vertexShader: from.vertexShader, fragmentShader: from.fragmentShader } as never, null as never), `${finish} ${open ? 'without' : 'with'} shadows`).not.toThrow()
        }
      }
    })

    it('is seen from above the ground, with nothing before the lens on a wide screen or on a phone held upright', async () => {
      const { id, making, site, shown, build } = await whole()
      const about = aboutBuilt(id, shown, making.stood!)
      const ground = about.groundOf(site)
      const model = build('medium')
      for (const [name, { eye }] of Object.entries({ ...about.views, ...Object.fromEntries(Object.entries(about.upright ?? {}).map(([view, each]) => [`${view} upright`, each])) })) expect(eye.y, name).toBeGreaterThan(ground(eye.x, eye.z) + 1)
      for (const [{ eye, at }, back] of [[about.door, 1], [about.upright?.door ?? about.door, 1.14]] as const) { // see USUAL_ASPECT in journey/hand.ts
        const from = eye.clone().sub(at).multiplyScalar(back).add(at)
        from.y = Math.max(from.y, ground(from.x, from.z) + about.hand.above)
        expect(between(model, about.turn, from, at.clone().lerp(from, 0.25)), `${back} times as far`).toBeNull()
      }
    })

    it('lets nobody fly through what it has built, on the way there or home', async () => {
      const { id, making, site, shown, build } = await whole()
      const model = build('medium')
      expect(wayIn(id, shown, making, site)).toMatchObject({ hill: 0, built: 0, home: 0 }) // as the baker asks of the true land
      const about = aboutBuilt(id, shown, making.stood!)
      const ground = about.groundOf(site)
      // trees give way, and somebody in a stadium or a wood goes out through what is over them
      const theirs = { ...model, parts: model.parts.filter(({ name, finish }) => /^(own|town) /.test(name) && finish !== 'leaves') }
      for (const [view, turn, aspect] of [[about.door, 0, 1366 / 768], [about.door, 180, 1366 / 768], [about.upright?.door ?? about.door, 0, 390 / 844]] as const) {
        const looker = new Looker(view, about.hand, ground)
        looker.aspect = aspect
        looker.turn(turn, 0)
        looker.step(1e9)
        const door = looker.sight()
        const path = plotPath(BOARD, sightOf(SEAT), door, aspect, looker.clearAt)
        const way = Array.from({ length: 100 }, (_, i) => path.at(path.before(i * 0.04))).map(({ eye, at }) => eye.add(at)).filter((spot) => spot.distanceTo(door.position) > BESIDE)
        way.slice(1).forEach((to, i) => expect(between(theirs, about.turn, way[i], to), `turned by ${turn}, ${Math.round(to.distanceTo(door.position))} m away`).toBeNull())
      }
    })

    it('has nothing before the lens however a hand turns it, far off or near', async () => {
      const { id, making, site, shown, build } = await whole()
      const model = build('medium') // this also says where a camera is carried over what is built
      const about = aboutBuilt(id, shown, making.stood!)
      const ground = about.groundOf(site)
      const crowns = crownsOf(model, about.turn)
      const camera = new PerspectiveCamera()
      for (const zoom of [1, 0.45]) for (const turn of [0, 45, 60, 90, 135, 180, -135, -90, -60, -45]) {
        const looker = new Looker(about.door, about.hand, ground)
        looker.aspect = 1366 / 768
        looker.turn(turn, 0)
        looker.zoom(zoom)
        looker.step(1e9)
        const { position: from, quaternion, fov, at } = looker.sight()
        camera.position.copy(from)
        camera.quaternion.copy(quaternion)
        camera.fov = fov
        camera.aspect = looker.aspect
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        const said = `turned by ${turn}, ${zoom} times as far`
        expect(from.y, said).toBeGreaterThan(ground(from.x, from.z) + 1)
        const left = from.distanceTo(at)
        const lens: Lens = { at: from, into: camera.matrixWorldInverse, half: [1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]], left, free: isFree(from, left, Object.values(about.views)) }
        const gone = (part: Part, i: number) => inTheWay(crowns.get(part)![i], lens)
        // a cross of rays through the middle of the picture: what is nearer than this fills a good part of it
        for (const [x, y] of [[0, 0], [-0.3, 0], [0.3, 0], [0, 0.3], [0, -0.3]]) {
          const to = new Vector3(x, y, 0.5).unproject(camera).sub(from).setLength(Math.min(NEAREST, left * 0.35)).add(from)
          expect(between(model, about.turn, from, to, gone), `${said}, looking ${x}, ${y}`).toBeNull()
        }
      }
    })
  })
}
