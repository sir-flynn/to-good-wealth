import { AgXToneMapping, Group, MathUtils, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { composeFinish } from '../../../src/scene/effects/composeFinish'
import type { Character } from '../../../src/scene/town/describe'
import { geometryOf, raiseTown } from '../../../src/scene/town/draw/handOver'
import { drawTown, type Detail, type DrawnTown } from '../../../src/scene/town/draw/town'
import { FINE, bytesOf } from '../../../src/scene/town/draw/weld'
import { planNamed } from '../../../src/scene/town/plans'
import { raiseBoard } from 'virtual:board'
import { drawCards, plotAt } from './cards'
import { evening } from './evening'
import { sampleTown, type Sample } from './samples'

/** Board units to a metre of a town. */
const SCALE = 1 / 12

export interface View { at: [number, number, number]; azimuth: number; elevation: number; distance: number; fov?: number }
export interface Job {
  towns?: (Sample & { at: [number, number]; turn: number; detail: Detail })[]
  cards?: { names: string[]; character: Character; look: number; colour: string; detail: Detail }
  /** All one grey, to judge the shapes alone. */
  grey?: boolean
  /** The playing board beside them, if the tool was given one. */
  board?: boolean
}
declare global { interface Window { stand: (job: Job) => Promise<unknown>; look: (view: View, width: number, height: number) => unknown; time: (frames: number) => Promise<unknown>; ready: boolean } }

const gl = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
Object.assign(gl, { toneMapping: AgXToneMapping, toneMappingExposure: 1.8 })
gl.shadowMap.enabled = true
gl.info.autoReset = false // a picture is drawn in many steps
gl.shadowMap.type = PCFShadowMap
document.body.append(gl.domElement)
const scene = new Scene()
const camera = new PerspectiveCamera(44, 1, 0.05, 3000)
const finish = composeFinish(gl, scene, camera, { ao: 'soft', bloom: 'soft', antialias: 'smaa', oversample: 1, lighting: 'full', samples: 4 })
const sky = evening(gl, scene)
let standing = new Group()
/** The towns alone, without the board. */
let towns = new Group()

async function put(drawn: DrawnTown, [x, z]: [number, number], turn: number, steps: number, grey: boolean) {
  const { town: painted, light } = raiseTown(drawn, steps)
  const town = grey ? new Mesh(geometryOf(drawn.mesh), new MeshStandardMaterial({ color: '#b9b0ba', roughness: 1 })) : painted
  town.position.set(x, 0, z)
  town.rotation.y = turn
  town.scale.setScalar(SCALE / FINE)
  light.uSun.value.copy((await sky).from).applyAxisAngle(new Vector3(0, 1, 0), -turn)
  light.uSun.value.y = Math.max(0.24, light.uSun.value.y)
  light.uSun.value.normalize()
  towns.add(town)
}

window.stand = async ({ towns: samples = [], cards, grey = false, board = false }) => {
  scene.remove(standing)
  standing.traverse((part) => { if (part instanceof Mesh) { part.geometry.dispose(); for (const each of [part.material].flat()) each.dispose() } })
  standing = new Group()
  towns = new Group()
  standing.add(towns)
  scene.add(standing)
  if (board) standing.add(await raiseBoard())
  const said = []
  for (const { at, turn, detail, ...sample } of samples) {
    const town = sampleTown(sample)
    const plan = await planNamed(`${sample.character}-${sample.plan}`)
    const start = performance.now()
    const drawn = drawTown(town, plan, sample.colour, detail)
    said.push({ town: `${sample.character}-${sample.plan}`, rank: town.rank, triangles: drawn.triangles, mb: +((bytesOf(drawn.mesh) + (drawn.heights.data.length + drawn.paints.data.length) * 1.33) / 1e6).toFixed(2), ms: Math.round(performance.now() - start) })
    await put(drawn, at, turn, detail.steps, grey)
  }
  if (cards) {
    const drawn = drawCards(cards.names, cards.character, cards.look, cards.colour, cards.detail)
    await put(drawn, [0, 0], 0, cards.detail.steps, grey)
    said.push({ triangles: drawn.triangles, plots: cards.names.map((_, i) => plotAt(i).map((v) => v * SCALE)) })
  }
  return said
}

window.look = async ({ at, azimuth, elevation, distance, fov = 40 }, width, height) => {
  const { update } = await sky
  gl.setPixelRatio(1)
  gl.setSize(width, height)
  finish.resize(width, height, 1, 1)
  const [a, e] = [azimuth * MathUtils.DEG2RAD, elevation * MathUtils.DEG2RAD]
  Object.assign(camera, { fov, aspect: width / height })
  camera.position.set(at[0] + distance * Math.sin(a) * Math.cos(e), at[1] + distance * Math.sin(e), at[2] + distance * Math.cos(a) * Math.cos(e))
  camera.lookAt(...at)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  for (let i = 0; i < 3; i++) {
    update(12 + i * 0.05, width, height)
    gl.info.reset()
    finish.composer.render()
  }
  return gl.getContext().getError()
}
/**
 * How long the graphics card takes over what was last looked at, without the towns and what they add, in thousandths of a second. The two take
 * turns and the quickest quarter of each counts, because whatever else a busy computer is doing only ever adds to it.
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
    finish.composer.render() // the first after a change is never typical
    const query = card.createQuery()
    card.beginQuery(timer.TIME_ELAPSED_EXT, query)
    gl.info.reset()
    finish.composer.render()
    card.endQuery(timer.TIME_ELAPSED_EXT)
    if (shown) calls = gl.info.render.calls
    while (!card.getQueryParameter(query, card.QUERY_RESULT_AVAILABLE)) await new Promise((done) => setTimeout(done, 2))
    if (!card.getParameter(timer.GPU_DISJOINT_EXT)) took[shown ? 'with' : 'without'].push(card.getQueryParameter(query, card.QUERY_RESULT) / 1e6)
    card.deleteQuery(query)
  }
  towns.visible = true
  const quick = (all: number[]) => all.sort((x, y) => x - y)[all.length >> 2]
  const without = quick(took.without)
  return { without: +without?.toFixed(2), towns: +(quick(took.with) - without).toFixed(2), calls }
}
void sky.then(() => { window.ready = true })
