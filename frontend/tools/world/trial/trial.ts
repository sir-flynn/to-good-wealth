import { FloatType, GLSL3, Mesh, NoToneMapping, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget, type Texture } from 'three'
import { breathe } from '../../../src/world/maps/breathe'
import { catalogue, creditsFor, filesFor, placesReady } from '../../../src/world/maps/catalogue'
import type { Detail } from '../../../src/world/maps/pack'
import { canSqueeze } from '../../../src/world/maps/squeeze'
import { createMapStore } from '../../../src/world/maps/store'
import { createUnpacker } from '../../../src/world/maps/unpacker'
import { createUploader } from '../../../src/world/maps/upload'
import { EARTH, LIE, lieOf, onMap, toEarth } from '../../../src/world/maps/where'

/** A bare page that does with the maps what the game will, so that trial.mjs can watch it. */
const gl = new WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#screen')!, preserveDrawingBuffer: true })
gl.toneMapping = NoToneMapping

const broken: string[] = []
document.addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) => broken.push(`${violatedDirective} ${blockedURI}`))

const tasks: number[] = []
new PerformanceObserver((list) => tasks.push(...list.getEntries().map(({ duration }) => duration))).observe({ entryTypes: ['longtask'] })

/** Every call to the card that holds the page up, so that a long task can be put down to something. */
const slow: string[] = []
const SLOW_MS = 16
const context = gl.getContext()
for (const name of Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)) {
  const own = Object.getOwnPropertyDescriptor(WebGL2RenderingContext.prototype, name)?.value
  if (typeof own !== 'function') continue
  Object.assign(context, {
    [name](...given: unknown[]) {
      const from = performance.now()
      const answer = own.apply(context, given)
      const ms = performance.now() - from
      if (ms > SLOW_MS) slow.push(`${name} ${Math.round(ms)}`)
      return answer
    },
  })
}

const scene = new Scene()
const uniforms = { map: { value: null as Texture | null }, kind: { value: 0 } }
const sheet = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
  glslVersion: GLSL3, uniforms, depthTest: false,
  vertexShader: 'out vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'precision highp sampler2D;uniform sampler2D map;uniform int kind;in vec2 q;out vec4 o;void main(){vec4 v=texture(map,q);o=vec4(kind==0?v.rgb:kind==1?vec3(v.rg,.5):kind==2?vec3(v.a):vec3(v.r/900.),1.);}',
}))
sheet.frustumCulled = false
scene.add(sheet)
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)

/** One picture as four bytes a dot, small enough to send back. */
function read(map: Texture, kind: number, width: number, height: number): Uint8Array {
  const target = new WebGLRenderTarget(width, height)
  uniforms.map.value = map
  uniforms.kind.value = kind
  gl.setRenderTarget(target)
  gl.render(scene, camera)
  const dots = new Uint8Array(width * height * 4)
  gl.readRenderTargetPixels(target, 0, 0, width, height, dots)
  gl.setRenderTarget(null)
  target.dispose()
  return dots
}
const middle = (map: Texture, kind: number) => [...read(map, kind, 1, 1).subarray(0, 3)]

async function run(detail: Detail, squeezed: boolean) {
  const [id] = placesReady(detail)
  if (!id) return null
  const store = createMapStore({ detail, unpacker: createUnpacker(), uploader: createUploader(gl, breathe, squeezed && canSqueeze(gl)) })
  // drawing all the while, as the board does, to see what gets in its way
  let drawing = true
  let last = performance.now()
  const gaps: number[] = []
  const draw = () => {
    if (!drawing) return
    const now = performance.now()
    gaps.push(now - last)
    last = now
    gl.setClearColor(0x334455)
    gl.clear()
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  tasks.length = slow.length = 0
  const before = store.ready(id)
  const from = performance.now()
  await store.prepare(id, new AbortController().signal)
  const ms = performance.now() - from
  await new Promise((resolve) => setTimeout(resolve, 100)) // long tasks are told of late
  drawing = false
  const place = store.place(id)!
  const maps = place.maps.map(({ look, lie, land, cloud, bytes }, i) => ({
    id: place.entries[i].id, bytes, colour: middle(look, 0), slopes: middle(lie, 1), water: middle(look, 2), land: middle(land, 3), cloud: cloud && middle(cloud, 3),
  }))
  // all of it on the screen, for somebody to look at: colours above, slopes below
  gl.autoClear = false
  const tile = Math.floor(960 / 7)
  place.maps.forEach(({ look, lie }, i) => [look, lie].forEach((map, row) => {
    uniforms.map.value = map
    uniforms.kind.value = row
    gl.setViewport(i * tile, 540 - (row + 1) * tile, tile - 2, tile - 2)
    gl.render(scene, camera)
  }))
  gl.autoClear = true
  gl.setViewport(0, 0, 960, 540)
  const error = gl.getContext().getError()
  const held = gl.info.memory.textures
  const told = {
    id, detail, squeezed: squeezed && canSqueeze(gl), ms: Math.round(ms), longTasks: tasks.map(Math.round), gaps: gaps.filter((gap) => gap > 50).map(Math.round), slow: [...slow], before, after: store.ready(id), maps, bytes: store.bytes, error,
    buildings: place.site?.buildings.length ?? 0, credits: creditsFor(filesFor(id, detail)!).map(({ wording }) => wording), held, left: 0,
  }
  store.dispose()
  told.left = gl.info.memory.textures
  return told
}

/**
 * How far the shader's sum for a map with its middle elsewhere is from the page's own, as a share of a dot of the picture, at its worst.
 * A dot for each of a few spots about the place, for each sort of map.
 */
function lies(): { half: number; off: number }[] {
  const place = { lat: 56.343, lng: -2.8, turn: 0 }
  const across = 16
  return [3125, 12_500, 50_000, 200_000, 800_000, 3_200_000].map((half) => {
    const [lat, lng] = toEarth(place, half * 0.25, -half * 0.3) // as far off as a shared map may be
    const lie = lieOf({ lat, lng, turn: 1.458, half }, place)
    const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      glslVersion: GLSL3, depthTest: false,
      uniforms: { at: { value: [lie.x, lie.z] }, stride: { value: [...lie.step] }, ball: { value: lie.ball ?? [1, 0, 0, 0, 1, 0, 0, 0, 1] }, bends: { value: lie.ball ? 1 : 0 }, reach: { value: half * 0.6 } },
      vertexShader: 'out vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;uniform vec2 at;uniform vec4 stride;uniform mat3 ball;uniform float bends,reach;in vec2 q;out vec4 o;${LIE}
        void main(){vec2 about=q*reach;float far=length(about),a=far/${EARTH}.;vec2 way=far>0.?about/far:vec2(0.);vec3 up=vec3(sin(a)*way.x,cos(a),sin(a)*way.y);o=vec4(bends>.5?onBall(up,ball):onFlat(about,at,stride),0.,1.);}`,
    }))
    quad.frustumCulled = false
    const only = new Scene()
    only.add(quad)
    const target = new WebGLRenderTarget(across, across, { type: FloatType })
    gl.setRenderTarget(target)
    gl.render(only, camera)
    const seen = new Float32Array(across * across * 4)
    gl.readRenderTargetPixels(target, 0, 0, across, across, seen)
    gl.setRenderTarget(null)
    let worst = 0
    for (let i = 0; i < across * across; i++) {
      const [right, down] = [i % across, Math.floor(i / across)].map((value) => (((value + 0.5) / across) * 2 - 1) * half * 0.6)
      const [x, z] = onMap(lie, right, down)
      worst = Math.max(worst, Math.hypot(seen[i * 4] - x, seen[i * 4 + 1] - z))
    }
    target.dispose()
    quad.geometry.dispose()
    quad.material.dispose()
    return { half, off: worst / ((2 * half) / 2048) }
  })
}

Object.assign(window, { trial: { run, lies, broken, places: catalogue.sites.map(({ id }) => id) } })
