import { AgXToneMapping, BoxGeometry, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import type { Happening, Holding, Player } from '../../../src/net/protocol'
import { composeFinish } from '../../../src/scene/effects/composeFinish'
import { fetchFinish } from '../../../src/scene/effects/finishing'
import type { Insets } from '../../../src/scene/camera/framing'
import { PRESETS } from '../../../src/settings/quality'
import { grounds } from '../../../src/scene/town/beacon/grounds'
import { sendSigns } from '../../../src/scene/town/draw/words'
import { fetchAll } from '../../../src/scene/town/fetched'
import { Shows } from '../../../src/scene/town/beacon/Shows'
import { changesIn } from '../../../src/scene/town/changes'
import { NEAR, type Level } from '../../../src/scene/town/draw/detail'
import { leanTowards, onTheWay, type Pose, poseOf, sightOf } from '../../../src/scene/town/flight'
import { table } from '../../../src/scene/town/stories'
import { evening } from '../stage/evening'
import { type Site, Stand } from './stand'

/** What somebody has, before and after, and what the server says of it. */
export interface Story {
  level: Level
  sites: Record<string, Site>
  before: Record<string, Holding[]>
  after: Record<string, Holding[]>
  happened: Omit<Happening, 'seq' | 'shot'>[]
  still?: boolean
}
export interface Look { playerId: string; block: number | null; angle: number; /** Leaning towards it from the seat, or this share of the way there. */ lean?: boolean; way?: number; insets?: Insets }
declare global { interface Window { tell: (story: Story) => Promise<unknown>; at: (seconds: number, look: Look, width: number, height: number) => unknown; ready: boolean } }

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 }
const gl = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
Object.assign(gl, { toneMapping: AgXToneMapping, toneMappingExposure: 1.8 })
gl.shadowMap.enabled = true
gl.shadowMap.type = PCFShadowMap
document.body.append(gl.domElement)
const scene = new Scene()
const camera = new PerspectiveCamera(44, 1, 0.5, 3000)
await fetchFinish(PRESETS.high)
const finish = composeFinish(gl, scene, camera, { ao: 'soft', bloom: 'soft', antialias: 'smaa', oversample: 1, lighting: 'full', samples: 4 })
const sky = evening(gl, scene)
// in place of the board, to see where it would be
const terrace = new Mesh(new BoxGeometry(12, 0.4, 9.6), new MeshStandardMaterial({ color: '#a183a6', roughness: 0.8 }))
terrace.position.y = 0.1
scene.add(terrace)

let shows: Shows | null = null
let stand: Stand | null = null
let now = 0

window.tell = async ({ level, sites, before, after, happened, still = false }) => {
  if (stand) scene.remove(stand.group)
  if (shows) { scene.remove(shows.group); shows.dispose() }
  await fetchAll()
  stand = new Stand(NEAR[level], PRESETS[level].arrival, (await sky).from.clone())
  shows = new Shows(PRESETS[level].bloom !== false)
  scene.add(stand.group, shows.group)
  grounds.current = stand
  const named = (owned: Record<string, Holding[]>) => { const made = table(owned); return { ...made, players: made.players.map((player, i): Player => ({ ...player, colour: ['#4f8f8a', '#c9705a'][i % 2] })) } }
  const [was, is] = [named(before), named(after)]
  await stand.put(was, sites)
  const news = changesIn(was, is, happened.map((each, i) => ({ ...each, seq: i + 1, shot: 1 })))
  for (const each of news) shows.add(each, still)
  await stand.put(is, sites)
  now = 0
  return news
}

const HOME: Pose = { position: new Vector3(-8, 8, 18), target: new Vector3(0, 0, 0), shiftX: 0, shiftY: 0 }

window.at = async (seconds, { playerId, block, angle, lean, way = 1, insets = NO_INSETS }, width, height) => {
  const { update } = await sky
  gl.setPixelRatio(1)
  gl.setSize(width, height)
  finish.resize(width, height, 1, 1)
  if (seconds > now) shows!.advance(now ? seconds - now : 0, () => true)
  if (!now) shows!.advance(seconds, () => true)
  now = seconds
  const island = stand!.island(playerId)!
  const room = { width, height, insets }
  const there = lean ? leanTowards(HOME, island, room) : poseOf(sightOf(island, block === null ? null : stand!.block(playerId, block), angle - 1, room, stand!.over(playerId)), room)
  const { position, target, shiftX, shiftY } = onTheWay(HOME, there, way)
  Object.assign(camera, { aspect: width / height })
  camera.position.copy(position)
  camera.lookAt(target)
  camera.setViewOffset(width, height, (-shiftX * width) / 2, (shiftY * height) / 2, width, height)
  camera.updateMatrixWorld()
  for (let i = 0; i < 2; i++) {
    while (sendSigns(gl));
    update(12 + seconds, width, height)
    finish.composer.render()
  }
  return gl.getContext().getError()
}
void sky.then(() => { window.ready = true })
