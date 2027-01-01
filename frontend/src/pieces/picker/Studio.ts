import {
  type BufferGeometry, Color, DirectionalLight, type Material, Mesh, MeshDepthMaterial, MeshStandardMaterial, NeutralToneMapping,
  OrthographicCamera, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer, type WebGLRenderTarget,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { PieceId } from '../../net/protocol'
import { castingSide } from '../../scene/change/castingSide'
import { board, cardDone } from '../../scene/cardDone'
import { deleteOnlyLinked } from '../../scene/deleteLinked'
import { oneAtATime } from '../../scene/pace/backlog'
import { nextTask } from '../../scene/compile'
import { rehearse } from '../../scene/rehearse'
import { reportOnlyFailures } from '../../scene/shaderReports'
import { makeFinishes } from '../kit/finishes'
import { turned } from '../kit/surfaces'
import { sculpt } from '../sculpt'

const LARGEST = 640
const THREE_QUARTER = 0.85
/** The turning stone under the preview; it keeps the frame steady whichever way a piece faces. */
const STONE_RADIUS = 0.42
const STONE_DEPTH = 0.05
/** How far the preview looks down, in radians. */
const TILT = 0.4
/** Room left around a piece in its picture. */
const MARGIN = 1.12
/** How soft the light of the room is. */
const BLUR = 0.04

/** What three looks for on every card. */
const ASKED_FOR = [
  'EXT_color_buffer_float', 'WEBGL_clip_cull_distance', 'OES_texture_float_linear', 'EXT_color_buffer_half_float', 'WEBGL_multisampled_render_to_texture',
  'WEBGL_render_shared_exponent', 'EXT_texture_filter_anisotropic',
]

/** One small offscreen renderer shared by every picture in the picker. Nothing in it is shared with the main scene. */
export class Studio {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private surroundings: WebGLRenderTarget | null = null
  private readonly geometries = new Map<PieceId, BufferGeometry>()
  private readonly subject = new Mesh<BufferGeometry, Material[]>()
  private readonly stone = new Mesh(
    turned([[STONE_RADIUS, -STONE_DEPTH], [STONE_RADIUS, -0.01], [STONE_RADIUS - 0.012, 0], [0, 0]], 64),
    new MeshStandardMaterial({ color: '#A183A6', roughness: 0.75 }),
  )
  private readonly portrait = new PerspectiveCamera(24, 1, 0.1, 10)
  private readonly icon = new OrthographicCamera()
  /** Kept for as long as the studio is open, as a shader goes with the last material that uses it. */
  private readonly spare = makeFinishes('#ffffff', 'high')
  private colour = ''

  /** Null if nobody wants it any more by the time it is ready. Made all at once, it would hold up the page that it is for. */
  static async open(wanted: () => boolean): Promise<Studio | null> {
    await nextTask() // the panel itself comes first
    const settle = board.gl ? oneAtATime(board.gl) : () => {} // both stand in the same line
    try {
      return await Studio.make(wanted)
    } finally {
      settle()
    }
  }

  private static async make(wanted: () => boolean): Promise<Studio | null> {
    if (board.gl) await cardDone(board.gl) // or the browser would have the page wait for the picture
    if (!wanted()) return null
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
    if (!context) throw new Error('There is no WebGL to spare')
    let [studio, opened]: [Studio | null, boolean] = [null, false]
    try {
      // three asks for these all at once, and for each of them the page would wait for the picture
      for (const name of ASKED_FOR) {
        await cardDone({ getContext: () => context })
        if (!wanted()) return null
        context.getExtension(name)
      }
      studio = new Studio(new WebGLRenderer({ canvas, context, alpha: true, antialias: true }))
      await nextTask()
      await studio.prepare(wanted)
      if (context.isContextLost()) throw new Error('The graphics card has given up')
      opened = wanted()
      return opened ? studio : null
    } finally {
      // a browser keeps only so many, and the next would cost the board its own
      if (!opened) {
        studio?.dispose()
        if (!context.isContextLost()) context.getExtension('WEBGL_lose_context')?.loseContext()
      }
    }
  }

  private constructor(renderer: WebGLRenderer) {
    this.renderer = renderer
    reportOnlyFailures(renderer)
    deleteOnlyLinked(renderer)
    this.renderer.setSize(LARGEST, LARGEST, false)
    this.renderer.toneMapping = NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.scene.environmentIntensity = 0.5

    const key = new DirectionalLight(new Color('#ffe0cf'), 2)
    key.position.set(-2.5, 4, 2.5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.normalBias = 0.01
    Object.assign(key.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 1, far: 9 })
    const fill = new DirectionalLight(new Color('#c9a8e0'), 1)
    fill.position.set(3, 2, 2)

    this.stone.receiveShadow = this.subject.receiveShadow = this.subject.castShadow = true
    this.scene.add(key, fill, this.stone, this.subject)
    this.icon.position.set(0, 1.6, 3)
    this.icon.lookAt(0, 0, 0)
    this.icon.updateMatrixWorld()
  }

  /** Has the graphics card make the shaders for the light of a room, and then for a piece in it. */
  private async prepare(wanted: () => boolean) {
    const { renderer, scene } = this
    const pmrem = new PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    let light: WebGLRenderTarget | null = null
    await rehearse(renderer, () => { light = pmrem.fromScene(room, BLUR) }, wanted)
    light!.dispose()
    if (wanted()) {
      this.surroundings = pmrem.fromScene(room, BLUR)
      scene.environment = this.surroundings.texture
      await rehearse(renderer, () => {
        const piece = new Mesh(this.stone.geometry, this.spare)
        // three draws the shadow of each with a material of its own
        const shadows = [...new Set(this.spare.map(castingSide))].map((side) => new Mesh(this.stone.geometry, new MeshDepthMaterial({ side })))
        for (const each of [piece, this.stone]) renderer.compile(each, this.portrait, scene)
        renderer.setRenderTarget(this.surroundings)
        for (const each of shadows) renderer.compile(each, this.portrait, scene)
        renderer.setRenderTarget(null)
      }, wanted)
    }
    room.dispose()
    pmrem.dispose()
  }

  thumbnail(piece: PieceId, colour: string, target: HTMLCanvasElement) {
    this.pose(piece, colour, THREE_QUARTER)
    this.stone.visible = false
    this.frameIcon()
    this.expose(target, this.icon)
  }

  /** The piece on a stone from the board, turned by `angle` from its best side. */
  preview(piece: PieceId, colour: string, angle: number, target: HTMLCanvasElement) {
    this.pose(piece, colour, THREE_QUARTER + angle)
    this.stone.visible = true
    this.portrait.aspect = target.width / target.height
    const top = this.subject.geometry.boundingBox?.max.y ?? 0
    const height = (top + STONE_DEPTH) * Math.cos(TILT) + STONE_RADIUS * 2 * Math.sin(TILT)
    const extent = Math.max(height, (STONE_RADIUS * 2) / this.portrait.aspect) * MARGIN
    const distance = extent / 2 / Math.tan((this.portrait.fov * Math.PI) / 360) + STONE_RADIUS / 2
    const middle = (top - STONE_DEPTH) / 2
    this.portrait.position.set(0, middle + distance * Math.sin(TILT), distance * Math.cos(TILT))
    this.portrait.lookAt(0, middle, 0)
    this.portrait.updateProjectionMatrix()
    this.expose(target, this.portrait)
  }

  dispose() {
    for (const geometry of this.geometries.values()) geometry.dispose()
    this.releaseFinishes()
    for (const material of this.spare) material.dispose()
    this.stone.geometry.dispose()
    this.stone.material.dispose()
    this.surroundings?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  private pose(piece: PieceId, colour: string, yaw: number) {
    let geometry = this.geometries.get(piece)
    if (!geometry) {
      geometry = sculpt(piece, 'high')
      geometry.computeBoundingBox()
      this.geometries.set(piece, geometry)
    }
    if (colour !== this.colour) {
      this.releaseFinishes()
      this.subject.material = makeFinishes(colour, 'high')
      this.colour = colour
    }
    this.subject.geometry = geometry
    this.subject.rotation.y = this.stone.rotation.y = yaw
    this.subject.updateMatrixWorld()
  }

  private releaseFinishes() {
    if (this.colour) for (const material of this.subject.material) material.dispose()
  }

  /** Fits the thumbnail camera to the outline of the piece, so each one fills its cell. */
  private frameIcon() {
    const position = this.subject.geometry.getAttribute('position')
    const toView = this.icon.matrixWorldInverse.clone().multiply(this.subject.matrixWorld)
    const low = new Vector3(Infinity, Infinity, 0)
    const high = new Vector3(-Infinity, -Infinity, 0)
    const point = new Vector3()
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(toView)
      low.min(point)
      high.max(point)
    }
    const half = (Math.max(high.x - low.x, high.y - low.y) / 2) * MARGIN
    const [x, y] = [(low.x + high.x) / 2, (low.y + high.y) / 2]
    Object.assign(this.icon, { left: x - half, right: x + half, bottom: y - half, top: y + half, near: 0.1, far: 10 })
    this.icon.updateProjectionMatrix()
  }

  private expose(target: HTMLCanvasElement, camera: OrthographicCamera | PerspectiveCamera) {
    const { width, height } = target
    this.renderer.setViewport(0, 0, width, height)
    this.renderer.setScissor(0, 0, width, height)
    this.renderer.setScissorTest(true)
    this.renderer.render(this.scene, camera)
    const picture = target.getContext('2d')
    picture?.clearRect(0, 0, width, height)
    // The viewport sits at the bottom left of the drawing buffer.
    picture?.drawImage(this.renderer.domElement, 0, LARGEST - height, width, height, 0, 0, width, height)
  }
}

/** Matches a canvas to its size on the page, a little over-sampled on plain screens, within what the studio can render. */
export function fitCanvas(canvas: HTMLCanvasElement) {
  const sharp = Math.min(Math.max(devicePixelRatio, 1.5), 2, LARGEST / Math.max(canvas.clientWidth, canvas.clientHeight, 1))
  const width = Math.max(1, Math.round(canvas.clientWidth * sharp))
  const height = Math.max(1, Math.round(canvas.clientHeight * sharp))
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
}
