import { type Camera, Color, DataTexture, EquirectangularReflectionMapping, FloatType, LinearFilter, type Object3D, PMREMGenerator, RGBAFormat, type WebGLRenderer } from 'three'
import type { Light } from './moods'

const [WIDTH, HEIGHT] = [64, 32]

/** A small, plainer copy of the sky, laid out from pole to pole, for whatever shines. */
export function skyDots({ top, mid, low, ground, grey }: Light): Float32Array<ArrayBuffer> {
  const dots = new Float32Array(WIDTH * HEIGHT * 4)
  const [t, high, middle, foot, soil] = [new Color(), new Color(top), new Color(mid), new Color(low), new Color(ground)]
  for (let y = 0; y < HEIGHT; y++) {
    const up = (y + 0.5) / HEIGHT * 2 - 1
    if (up < 0) t.copy(soil).multiplyScalar(0.55)
    else t.copy(foot).lerp(middle, Math.min(1, up / 0.18)).lerp(high, Math.min(1, Math.max(0, (up - 0.12) / 0.5)))
    const plain = t.r * 0.3 + t.g * 0.55 + t.b * 0.15
    t.lerp(new Color(plain, plain, plain), grey)
    for (let x = 0; x < WIDTH; x++) dots.set([t.r, t.g, t.b, 1], (y * WIDTH + x) * 4)
  }
  return dots
}

function mirrored(light: Light): DataTexture {
  const sky = new DataTexture(skyDots(light), WIDTH, HEIGHT, RGBAFormat, FloatType)
  sky.mapping = EquirectangularReflectionMapping
  sky.minFilter = sky.magFilter = LinearFilter
  sky.needsUpdate = true
  return sky
}

/** Makes the sky ready for rough and smooth things alike to mirror, so that three.js need not do it in the middle of a picture. */
export function createReflector(gl: WebGLRenderer) {
  let rehearsing: Promise<unknown>[] | null = null
  // three has no way to prepare the shaders of its generator, and the page would stand still for over half a second while the card makes them.
  // So it goes through the motions once, and whatever it would have drawn is only prepared
  const rehearsed = new Proxy(gl, {
    get: (_, name) => (name === 'render' && rehearsing
      ? (scene: Object3D, camera: Camera) => { rehearsing?.push(gl.compileAsync(scene, camera)) }
      : Reflect.get(gl, name, gl) as unknown),
    set: (_, name, value) => Reflect.set(gl, name, value, gl),
  })
  const generator = new PMREMGenerator(rehearsed)
  const of = (light: Light) => {
    const sky = mirrored(light)
    try {
      return generator.fromEquirectangular(sky)
    } finally {
      sky.dispose()
    }
  }
  return {
    of,
    async prepare(light: Light) {
      const waits = rehearsing = []
      try {
        of(light).dispose()
      } finally {
        rehearsing = null
      }
      await Promise.all(waits)
    },
    dispose() { generator.dispose() },
  }
}
