import { AgXToneMapping, Group, MathUtils, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { fetched, fetchFinish, finishes } from '../../../src/scene/effects/finishing'
import type { Character } from '../../../src/scene/town/describe'
import { geometryOf, raiseTown } from '../../../src/scene/town/draw/handOver'
import { dig } from '../../../src/scene/town/draw/material'
import { sendSigns } from '../../../src/scene/town/draw/words'
import { drawTown, type Detail, type DrawnTown } from '../../../src/scene/town/draw/town'
import { FINE, bytesOf } from '../../../src/scene/town/draw/weld'
import { fetchAll } from '../../../src/scene/town/fetched'
import type { Plan } from '../../../src/scene/town/plans/plan'
import { planNamed } from '../../../src/scene/town/plans'
import type { Level } from '../../../src/settings/levels'
import { PRESETS } from '../../../src/settings/quality'
import { raiseBoard } from 'virtual:board'
import { drawCards, plotAt } from './cards'
import { evening } from './evening'
import { compared, keeper } from './measure'
import { sampleTown, type Sample } from './samples'

/** Board units to a metre of a town. */
const SCALE = 1 / 12

export interface View { at: [number, number, number]; azimuth: number; elevation: number; distance: number; fov?: number }
export interface Job {
  towns?: (Sample & { at: [number, number]; turn: number; detail: Detail; /** A block that is lowered out of sight. */ sunk?: number })[]
  cards?: { names: string[]; character: Character; look: number; colour: string; detail: Detail }
  /** Painted in one call, to see what it saves to lay down first how far away everything is. */
  once?: boolean
  /** All one grey, to judge the shapes alone. */
  grey?: boolean
  /** The playing board beside them, if the tool was given one. */
  board?: boolean
}
declare global { interface Window { stand: (job: Job) => Promise<unknown>; look: (view: View, width: number, height: number) => unknown; time: (frames: number) => Promise<unknown>; ready: boolean } }

/** The finish of the pictures is the game's own on this level. shoot.mjs opens the page again for another. */
const level = (new URLSearchParams(location.search).get('level') ?? 'high') as Level
const preset = PRESETS[level]
// as in the game, the lowest level has no finishing steps, and the screen smooths its edges
const gl = new WebGLRenderer({ antialias: !finishes(preset), preserveDrawingBuffer: true })
Object.assign(gl, { toneMapping: AgXToneMapping, toneMappingExposure: 1.8 })
gl.shadowMap.enabled = Boolean(preset.shadows)
gl.info.autoReset = false // a picture is drawn in many steps
gl.shadowMap.type = PCFShadowMap
document.body.append(gl.domElement)
const scene = new Scene()
const camera = new PerspectiveCamera(44, 1, 0.05, 3000)
await fetchFinish(preset)
const finish = finishes(preset) ? fetched.compose!(gl, scene, camera, preset) : null
const picture = () => (finish ? finish.composer.render() : gl.render(scene, camera))
const stage = keeper()
const sky = evening(gl, scene)
let standing = new Group()
/** The towns alone, without the board. */
let towns = new Group()

async function put(drawn: DrawnTown, [x, z]: [number, number], turn: number, steps: number, { grey, once }: Job, sunk?: { at: number; lots: Plan['blocks'] }) {
  const { town: painted, light, dispose } = raiseTown(drawn, steps)
  stage.hold(dispose)
  if (once) painted.children[0].visible = false
  const town = grey ? new Mesh(geometryOf(drawn.mesh), new MeshStandardMaterial({ color: '#b9b0ba', roughness: 1 })) : painted
  town.position.set(x, 0, z)
  town.rotation.y = turn
  town.scale.setScalar(SCALE / FINE)
  light.uSun.value.copy((await sky).from).applyAxisAngle(new Vector3(0, 1, 0), -turn)
  light.uSun.value.y = Math.max(0.24, light.uSun.value.y)
  light.uSun.value.normalize()
  if (sunk) {
    light.uSunk.value[sunk.at] = 42
    dig(light, sunk.lots, light.uSunk.value)
  }
  towns.add(town)
}

const everything = fetchAll()
window.stand = async (job) => {
  await everything
  const { towns: samples = [], cards, board } = job
  scene.remove(standing)
  stage.letGo()
  standing.traverse((part) => { if (part instanceof Mesh) { part.geometry.dispose(); for (const each of [part.material].flat()) each.dispose() } })
  standing = new Group()
  towns = new Group()
  standing.add(towns)
  scene.add(standing)
  if (board) standing.add(await raiseBoard())
  const said = []
  for (const { at, turn, detail, sunk, ...sample } of samples) {
    const town = sampleTown(sample)
    const plan = await planNamed(`${sample.character}-${sample.plan}`)
    const start = performance.now()
    const drawn = drawTown(town, plan, sample.colour, detail)
    said.push({ town: `${sample.character}-${sample.plan}`, rank: town.rank, triangles: drawn.triangles, mb: +((bytesOf(drawn.mesh) + (drawn.heights.data.length + drawn.paints.data.length) * 1.33) / 1e6).toFixed(2), ms: Math.round(performance.now() - start) })
    await put(drawn, at, turn, detail.steps, job, sunk === undefined ? undefined : { at: sunk, lots: plan.blocks })
  }
  if (cards) {
    const drawn = drawCards(cards.names, cards.character, cards.look, cards.colour, cards.detail)
    await put(drawn, [0, 0], 0, cards.detail.steps, job)
    said.push({ triangles: drawn.triangles, plots: cards.names.map((_, i) => plotAt(i).map((v) => v * SCALE)) })
  }
  return said
}

window.look = async ({ at, azimuth, elevation, distance, fov = 40 }, width, height) => {
  const { update } = await sky
  gl.setPixelRatio(1)
  gl.setSize(width, height)
  finish?.resize(width, height, 1, preset.oversample)
  const [a, e] = [azimuth * MathUtils.DEG2RAD, elevation * MathUtils.DEG2RAD]
  Object.assign(camera, { fov, aspect: width / height })
  camera.position.set(at[0] + distance * Math.sin(a) * Math.cos(e), at[1] + distance * Math.sin(e), at[2] + distance * Math.cos(a) * Math.cos(e))
  camera.lookAt(...at)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  for (let i = 0; i < 3; i++) {
    while (sendSigns(gl));
    update(12 + i * 0.05, width, height)
    gl.info.reset()
    picture()
  }
  return gl.getContext().getError()
}
/**
 * How long the graphics card takes over what was last looked at, without the towns and what they add: see measure.ts. The two take turns, so
 * that whatever else the computer does falls on both alike.
 */
window.time = async (frames) => {
  const card = gl.getContext() as WebGL2RenderingContext
  const timer = card.getExtension('EXT_disjoint_timer_query_webgl2')
  if (!timer) return 'this card cannot say'
  const took: Record<'with' | 'without', number[]> = { with: [], without: [] }
  let calls = 0
  for (let i = 0; i < frames * 2; i++) {
    const shown = i % 2 === 0
    towns.visible = shown
    picture() // the first after a change is never typical
    const query = card.createQuery()
    card.beginQuery(timer.TIME_ELAPSED_EXT, query)
    gl.info.reset()
    picture()
    card.endQuery(timer.TIME_ELAPSED_EXT)
    if (shown) calls = gl.info.render.calls
    while (!card.getQueryParameter(query, card.QUERY_RESULT_AVAILABLE)) await new Promise((done) => setTimeout(done, 2))
    if (!card.getParameter(timer.GPU_DISJOINT_EXT)) took[shown ? 'with' : 'without'].push(card.getQueryParameter(query, card.QUERY_RESULT) / 1e6)
    card.deleteQuery(query)
  }
  towns.visible = true
  return { level, calls, textures: gl.info.memory.textures, times: compared(took.with, took.without) }
}
void sky.then(() => { window.ready = true })
