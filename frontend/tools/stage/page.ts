import { type Camera, type Scene, WebGLRenderer } from 'three'
import { LikeScreen } from '../../src/scene/stage/likeScreen'
import { Showing } from '../../src/scene/stage/Showing'
import { likeTheGame, loneBall, smallScene } from './scene'

const WIDTH = 480
const HEIGHT = 300
const COLOURS = [0, 1, 2]
/** Not a neat share, so that any mistake in finding the part in use would show. */
const PART = [333, 208] as const

export interface Difference { most: number; dots: number }
declare global { interface Window { check: () => Record<string, Difference | number | string> } }

/** `antialias` as the canvas has it when a player starts on Low, and as every other level has it. */
function renderer(antialias: boolean, width = WIDTH, height = HEIGHT) {
  const gl = new WebGLRenderer({ antialias, alpha: true, preserveDrawingBuffer: true })
  gl.setSize(width, height, false)
  likeTheGame(gl)
  document.body.append(gl.domElement)
  return gl
}

function onScreen(gl: WebGLRenderer) {
  const context = gl.getContext()
  const { drawingBufferWidth: w, drawingBufferHeight: h } = context
  const dots = new Uint8Array(w * h * 4)
  gl.setRenderTarget(null)
  context.readPixels(0, 0, w, h, context.RGBA, context.UNSIGNED_BYTE, dots)
  return dots
}

function inTarget(gl: WebGLRenderer, like: LikeScreen) {
  const dots = new Uint8Array(like.width * like.height * 4)
  gl.readRenderTargetPixels(like.target, 0, 0, like.width, like.height, dots)
  return dots
}

function draw(gl: WebGLRenderer, { scene, camera }: { scene: Scene; camera: Camera }, to: LikeScreen | null, clear = false) {
  gl.setRenderTarget(to?.target ?? null)
  if (clear) gl.setClearColor(0, 0)
  gl.render(scene, camera)
}

/** Cut-out edges leave the screen a little see-through, and what is shown is always solid, so for that only `colours` are compared. */
function apart(a: Uint8Array, b: Uint8Array, channels = [0, 1, 2, 3]): Difference {
  if (a.length !== b.length) return { most: 256, dots: Infinity }
  let [most, dots] = [0, 0]
  for (let i = 0; i < a.length; i += 4) {
    const worst = Math.max(...channels.map(j => Math.abs(a[i + j] - b[i + j])))
    most = Math.max(most, worst)
    if (worst) dots++
  }
  return { most, dots }
}

/** Colours, as they would be if the screen itself had laid `over` on `under`. */
function laid(under: Uint8Array, over: Uint8Array, share: number) {
  return under.map((dot, i) => (i % 4 === 3 ? 255 : Math.round(over[i] * share + dot * (1 - (over[i | 3] / 255) * share))))
}

window.check = () => {
  const gl = renderer(true)
  const context = gl.getContext()
  const world = smallScene(WIDTH / HEIGHT)
  const full = new LikeScreen(WIDTH, HEIGHT)
  const showing = new Showing()

  draw(gl, world, null)
  const screen = onScreen(gl)
  const shaders = gl.info.programs!.length
  draw(gl, world, full)
  const target = inTarget(gl, full)
  const moreShaders = gl.info.programs!.length - shaders
  showing.fill(gl, full)
  const shown = onScreen(gl)

  // the larger picture is still there, so anything read from outside the part would show
  const small = new LikeScreen(...PART)
  draw(gl, world, small)
  const inSmall = inTarget(gl, small)
  full.use(...PART)
  draw(gl, world, full)
  const inPart = inTarget(gl, full)
  showing.fill(gl, small)
  const smallShown = onScreen(gl)
  showing.fill(gl, full)
  const partShown = onScreen(gl)

  const planet = new LikeScreen(WIDTH, HEIGHT)
  draw(gl, loneBall(WIDTH / HEIGHT), planet, true)
  const ball = inTarget(gl, planet)
  full.use(WIDTH, HEIGHT)
  draw(gl, world, full)
  showing.fill(gl, full, planet, 0.6)
  const mixed = onScreen(gl)
  showing.fill(gl, full)
  showing.lay(gl, planet, 0.6)
  const over = onScreen(gl)

  const plain = renderer(false)
  const elsewhere = new LikeScreen(WIDTH, HEIGHT)
  const again = smallScene(WIDTH / HEIGHT)
  draw(plain, again, elsewhere)
  new Showing().fill(plain, elsewhere)

  const card = context.getExtension('WEBGL_debug_renderer_info')
  return {
    card: String(context.getParameter(card?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER)),
    'dots of it that are see-through': shown.filter((dot, i) => i % 4 === 3 && dot !== 255).length,
    'dots of the scene that are not its background': screen.filter((dot, i) => i % 4 === 0 && dot !== screen[0]).length,
    'dots the ball covers': ball.filter((dot, i) => i % 4 === 3 && dot === 255).length,
    'the screen and the target': apart(screen, target),
    'the target and what is shown of it': apart(target, shown, COLOURS),
    'the screen and what a canvas without edges of its own shows': apart(screen, onScreen(plain), COLOURS),
    'a small target and part of a large one': apart(inSmall, inPart),
    'the two of them, shown': apart(smallShown, partShown),
    'mixed in the copy and by our own sum': apart(mixed, laid(target, ball, 0.6)),
    'laid over the canvas and by our own sum': apart(over, laid(target, ball, 0.6)),
    'shaders made for the target alone': moreShaders,
    'errors of the card': context.getError() + plain.getContext().getError(),
  }
}
