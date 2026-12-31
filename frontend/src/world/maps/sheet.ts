import { Mesh, OrthographicCamera, PlaneGeometry, Scene, WebGLRenderTarget, type Material, type WebGLRenderer } from 'three'

/** Paints a whole picture with one material, leaving the renderer as it was found. */
export interface Sheet {
  /** Has the graphics card make a material's shader in its own time. The one that squeezes would otherwise stop the page for two seconds. */
  prepare(material: Material): Promise<void>
  draw(material: Material, to: WebGLRenderTarget): void
  /** Draws whole numbers and brings them back to the page, without making it wait for the card. */
  read(material: Material, from: WebGLRenderTarget): Promise<Uint32Array<ArrayBuffer>>
  dispose(): void
}

const LOOK_AGAIN_MS = 4

/** Resolves once the card has done everything it was given so far. */
function finished(context: WebGL2RenderingContext): Promise<void> {
  const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
  context.flush()
  return new Promise((resolve, reject) => {
    const look = () => {
      const now = fence ? context.clientWaitSync(fence, 0, 0) : context.WAIT_FAILED
      if (now === context.TIMEOUT_EXPIRED && !context.isContextLost()) return void setTimeout(look, LOOK_AGAIN_MS)
      context.deleteSync(fence)
      if (now === context.WAIT_FAILED || context.isContextLost()) reject(new Error('The graphics card stopped answering.'))
      else resolve()
    }
    look()
  })
}

export function createSheet(gl: WebGLRenderer): Sheet {
  const context = gl.getContext() as WebGL2RenderingContext
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const mesh = new Mesh(new PlaneGeometry(2, 2))
  mesh.frustumCulled = false
  scene.add(mesh)
  const small = new WebGLRenderTarget(1, 1, { depthBuffer: false })

  function onto<T>(target: WebGLRenderTarget, material: Material, work: () => T): T {
    mesh.material = material
    const [before, face, level] = [gl.getRenderTarget(), gl.getActiveCubeFace(), gl.getActiveMipmapLevel()]
    // asking the card whether a shader has faults makes the page wait for it. tools/world/trial.mjs finds out by looking at the pictures
    const { checkShaderErrors } = gl.debug
    gl.debug.checkShaderErrors = false
    gl.setRenderTarget(target)
    try {
      return work()
    } finally {
      gl.debug.checkShaderErrors = checkShaderErrors
      gl.setRenderTarget(before, face, level)
    }
  }

  return {
    // three makes one shader for the screen and another for a target, so it has to be told which this is
    prepare: async (material) => { await onto(small, material, () => gl.compileAsync(scene, camera)) },
    draw: (material, to) => onto(to, material, () => gl.render(scene, camera)),
    async read(material, from) {
      // not three's own way of reading, which turns this down on cards that only prefer another type. Every card can do it
      const buffer = onto(from, material, () => {
        gl.render(scene, camera)
        const pixels = context.createBuffer()
        context.bindBuffer(context.PIXEL_PACK_BUFFER, pixels)
        context.bufferData(context.PIXEL_PACK_BUFFER, from.width * from.height * 16, context.STREAM_READ)
        context.readPixels(0, 0, from.width, from.height, context.RGBA_INTEGER, context.UNSIGNED_INT, 0)
        context.bindBuffer(context.PIXEL_PACK_BUFFER, null)
        return pixels
      })
      const whole = new Uint32Array(from.width * from.height * 4)
      try {
        await finished(context)
        context.bindBuffer(context.PIXEL_PACK_BUFFER, buffer)
        context.getBufferSubData(context.PIXEL_PACK_BUFFER, 0, whole)
        context.bindBuffer(context.PIXEL_PACK_BUFFER, null)
      } finally {
        context.deleteBuffer(buffer)
      }
      return whole
    },
    dispose() {
      small.dispose()
      mesh.geometry.dispose()
    },
  }
}
