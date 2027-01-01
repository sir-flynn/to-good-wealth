import {
  type Camera, Color, DataTexture, type DirectionalLight, Matrix4, Mesh, MeshStandardMaterial, type Object3D, PerspectiveCamera, Plane, type Scene, SRGBColorSpace, type Texture, Vector2, Vector3, Vector4, type WebGLRenderer, WebGLRenderTarget,
} from 'three'
import type { Given } from '../../kit/finishes'
import { finish, NOISE } from '../../kit/finishes/patch'
import { cutAt, ontoPicture } from '../../light/clip'
import { targetBytes } from '../../light/mirror'
import { PANE } from './measures'

// Walls of mirror. Each draws the place a second time from behind the glass, cut to the part of the picture that the wall fills, and without what is too
// small or too far off to be missed. That is little enough for the smallest screens too, whose pictures only have fewer dots.

/** Which wall it is, in the house's own axes: a spot on it and the way it faces. */
export interface Side { at: readonly [u: number, y: number, v: number]; way: readonly [u: number, y: number, v: number] }

/** How far over its edges a true mirror sees, as its panes lean a little and ask for what lies beside. */
const MARGIN = 0.04
const MIRROR = /^mirror/
/** Nor the thin frame about it, which stands out by less than a pane leans. */
const isGlass = (thing: Object3D) => MIRROR.test(String(thing.userData.finish)) || thing.name.startsWith('own frame')
/** What a true mirror leaves out: whatever is too small or too far off to be told apart in it. */
const isSlight = (thing: Object3D) => /^(small stones|brush hill|fine brush|far stones|own pick-up)/.test(thing.name)
/** How sharp a wall is: the dots of its picture for each of the screen's, the most that there is room for, across and up, and how many samples smooth its edges. */
export interface Sharp { each: number; wide: number; high: number; samples: 2 | 4 }

/** A target that is drawn to as the screen is, so that no shader has to be made again for it. */
function likeScreen({ wide, high, samples }: Sharp) {
  const target = new WebGLRenderTarget(wide, high, { samples, resolveDepthBuffer: false })
  target.texture.colorSpace = SRGBColorSpace
  target.texture.internalFormat = 'RGBA8'
  return Object.assign(target, { isXRRenderTarget: true, scissorTest: true })
}

/**
 * What the walls of one place draw into, by what keeps it. One will do for all of them, as each is drawn right after its own picture and before the
 * next: three.js asks a thing what it needs just before it draws it.
 */
const shared = new WeakMap<Given['keep'], ReturnType<typeof likeScreen>>()
function targetOf(keep: Given['keep'], sharp: Sharp) {
  const target = shared.get(keep) ?? likeScreen(sharp)
  if (!shared.has(keep)) keep({ bytes: targetBytes(target), dispose: () => target.dispose() })
  shared.set(keep, target)
  return target
}

const white = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
white.needsUpdate = true

/** Draws the scene into something else in the middle of a picture, and leaves everything as it was. */
function aside(gl: WebGLRenderer, scene: Scene, hides: (thing: Object3D) => boolean, shade: { value: unknown } | undefined, work: () => void) {
  const { autoClear, shadowMap: { autoUpdate } } = gl
  const [before, corners, hidden] = [gl.getRenderTarget(), shade?.value, [] as Object3D[]]
  scene.traverse((thing) => { if (thing.visible && thing instanceof Mesh && hides(thing)) hidden.push(thing) })
  for (const thing of hidden) thing.visible = false
  if (shade) shade.value = white // the soft corners of the picture itself are not those of its reflection
  gl.shadowMap.autoUpdate = false
  gl.autoClear = true
  try {
    work()
  } finally {
    for (const thing of hidden) thing.visible = true
    if (shade) shade.value = corners
    gl.shadowMap.autoUpdate = autoUpdate
    gl.autoClear = autoClear
    gl.setRenderTarget(before)
  }
}

/** Every pane leans a hair's breadth in a way of its own, so that the picture breaks at each joint. */
const LOOK = `uniform sampler2D uSeen;uniform vec3 uSun,uSunColour,uFace;varying vec3 vAt;varying vec2 vPane;${NOISE}
  vec3 offPane(){vec2 lean=vec2(h21(vec2(floor(vPane.x),3.)),h21(vec2(floor(vPane.x),8.)))-.5;vec3 side=normalize(cross(uFace,vec3(0.,1.,0.)));
    vec3 bow=(side*(fract(vPane.x)-.5)+vec3(0.,1.,0.)*(vPane.y-.5)*.6)*9e-4;return normalize(uFace+(side*lean.x+vec3(0.,1.,0.)*lean.y)*7.8e-3+bow);}`
/** What the glass does to what it shows: a little is lost, its foot is dusty, and the sun itself burns. */
const LAID = `vec3 glow=vec3(0.);{float q=max(dot(off,uSun),0.);float free=smoothstep(.34,.62,dot(seen,vec3(.3,.55,.15)));// a small hard disc, and rays from it that are another in each pane, as each leans and is polished in its own way
  vec3 over=normalize(cross(uSun,vec3(0.,1.,0.))),high=cross(over,uSun);vec2 o=vec2(dot(off,over),dot(off,high));float r=length(o)+1e-5,turn=atan(o.y,o.x)+h21(vec2(floor(vPane.x),5.))*3.1;
  float rays=pow(abs(cos(turn*2.)),90.)+.5*pow(abs(cos(turn*3.+1.)),60.);glow=(vec3(1.,.97,.88)*smoothstep(7.6e-3,6.6e-3,r)*3.+uSunColour*(.5*exp(-r*95.)+rays*.42*exp(-r*26.)*(.5+.9*h21(vec2(floor(vPane.x),6.)))+.07*exp(-r*9.)))*step(0.,dot(off,uSun))*free;}
  float dust=smoothstep(.09,.0,vPane.y)*(.35+.65*vn(vec2(vPane.x*14.,vPane.y*30.)))*.34+.035*smoothstep(.45,.8,vn(vPane*vec2(5.,2.)));
  float edge=min(fract(vPane.x),1.-fract(vPane.x))*${PANE}.;float fine=fwidth(vPane.x)*${PANE}.;float joint=smoothstep(.011+fine*.7,.004,edge)*clamp(.022/fine,.3,1.);
  vec3 film=gl_FragColor.rgb;gl_FragColor.rgb=mix(seen*vec3(.895,.915,.905),film,dust)+glow;gl_FragColor.rgb*=1.-.86*joint;`

/** What a mirror needs of the light of the place: where the sun stands, and its colour. */
function readSun(scene: Scene, sun: Vector3, colour: Color) {
  const lamp = scene.children.find((thing) => (thing as DirectionalLight).isDirectionalLight) as DirectionalLight | undefined
  if (!lamp) return
  sun.copy(lamp.position).sub(lamp.target.position).normalize()
  colour.copy(lamp.color).convertLinearToSRGB()
}

function glass(name: string, { at, way }: Side, fragment: string, seen: string, uniforms: Record<string, { value: unknown }>, prepare: (gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, glass: { spot: Vector3; face: Vector3; mesh: Object3D; shade?: { value: unknown } }) => void) {
  const [sun, sunColour, face, spot] = [new Vector3(0, 1, 0), new Color(), new Vector3(), new Vector3()]
  const material = finish(name, new MeshStandardMaterial({ color: '#b8a68c', roughness: 0.9, metalness: 0 }), {
    uniforms: { ...uniforms, uSun: { value: sun }, uSunColour: { value: sunColour }, uFace: { value: face } },
    vertex: {
      '#include <common>': '#include <common>\nvarying vec3 vAt;varying vec2 vPane;attribute vec2 metres;',
      '#include <begin_vertex>': '#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;vPane=metres;',
    },
    fragment: {
      '#include <common>': `#include <common>\n${LOOK}${fragment}`,
      '#include <colorspace_fragment>': `#include <colorspace_fragment>\n{vec3 into=normalize(vAt-cameraPosition),off=reflect(into,offPane());${seen}${LAID}}`,
    },
  })
  let shader: { uniforms: Record<string, { value: unknown }> } | undefined
  const compile = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (made, gl) => {
    compile(made, gl)
    shader = made
  }
  let busy = false
  material.onBeforeRender = (gl: WebGLRenderer, scene: Scene, camera: Camera, _: unknown, mesh: Object3D) => {
    if (busy || !(camera instanceof PerspectiveCamera)) return
    busy = true
    try {
      readSun(scene, sun, sunColour)
      spot.set(...at).applyMatrix4(mesh.matrixWorld)
      face.set(...way).transformDirection(mesh.matrixWorld)
      prepare(gl, scene, camera, { spot, face, mesh, shade: shader?.uniforms.cShade })
    } finally {
      busy = false
    }
  }
  return material
}

/** A mirror that draws the place again for every picture. */
export function mirror(name: string, side: Side, sharp: Sharp, keep: Given['keep']) {
  const target = targetOf(keep, sharp)
  const LARGEST = new Vector2(target.width, target.height)
  const seen = { value: white as Texture }
  const [into, used] = [{ value: new Matrix4() }, { value: new Vector2(1, 1) }]
  const camera = new PerspectiveCamera()
  const [from, plane, corner, view, flip] = [new Vector3(), new Plane(), new Vector3(), new Vector4(), new Matrix4()]
  return glass(name, side, 'uniform mat4 uInto;uniform vec2 uUsed;', // the picture is that of an eye behind the glass; a ray that leans is followed for forty metres
    'vec4 p=uInto*vec4(vAt+off*4.,1.);vec3 seen=texture2D(uSeen,clamp(p.xy/p.w,.001,.999)*uUsed).rgb;',
    { uSeen: seen, uInto: into, uUsed: used }, (gl, scene, lens, { spot, face, mesh, shade }) => {
      from.setFromMatrixPosition(lens.matrixWorld)
      const before = from.sub(spot).dot(face)
      if (before < 0.02) return
      seen.value = target.texture
      // the same lens, as it would be on the far side of the glass
      const [n, d] = [face, spot.dot(face)]
      flip.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, 2 * d * n.x, -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, 2 * d * n.y, -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, 2 * d * n.z, 0, 0, 0, 1)
      // turned over once more, left for right, as an eye cannot be turned inside out
      camera.matrixWorld.copy(flip).multiply(lens.matrixWorld).multiply(new Matrix4().makeScale(-1, 1, 1))
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
      camera.matrixAutoUpdate = camera.matrixWorldAutoUpdate = false
      // the part of the picture that the wall fills, in that lens
      const box = ((mesh as Mesh).geometry.boundingBox ?? ((mesh as Mesh).geometry.computeBoundingBox(), (mesh as Mesh).geometry.boundingBox))!
      let [x0, x1, y0, y1] = [1, -1, 1, -1]
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(mesh.matrixWorld).applyMatrix4(lens.matrixWorldInverse)
        if (corner.z > -lens.near) {
          [x0, x1, y0, y1] = [-1, 1, -1, 1]
          break
        }
        corner.applyMatrix4(lens.projectionMatrix)
        ;[x0, x1, y0, y1] = [Math.min(x0, -corner.x), Math.max(x1, -corner.x), Math.min(y0, corner.y), Math.max(y1, corner.y)]
      }
      ;[x0, x1, y0, y1] = [Math.max(-1.1, x0 - MARGIN), Math.min(1.1, x1 + MARGIN), Math.max(-1.1, y0 - MARGIN), Math.min(1.1, y1 + MARGIN)]
      if (x1 <= x0 || y1 <= y0) return
      const [sx, sy] = [2 / (x1 - x0), 2 / (y1 - y0)]
      camera.near = lens.near
      camera.far = lens.far
      const e = camera.projectionMatrix.copy(lens.projectionMatrix).elements
      e[8] = -e[8] * sx + (x0 + x1) / 2 * sx
      e[0] *= sx
      e[9] = e[9] * sy + (y0 + y1) / 2 * sy
      e[5] *= sy
      ontoPicture(into.value, camera.projectionMatrix, camera.matrixWorldInverse)
      cutAt(camera.projectionMatrix, plane.setFromNormalAndCoplanarPoint(face, spot).applyMatrix4(camera.matrixWorldInverse))
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      gl.getCurrentViewport(view)
      const [w, h] = [Math.min(LARGEST.x, Math.max(16, Math.ceil((x1 - x0) / 2 * view.z * sharp.each))), Math.min(LARGEST.y, Math.max(16, Math.ceil((y1 - y0) / 2 * view.w * sharp.each)))]
      target.viewport.set(0, 0, w, h)
      target.scissor.set(0, 0, w, h)
      used.value.set(w / LARGEST.x, h / LARGEST.y)
      aside(gl, scene, (thing) => isGlass(thing) || isSlight(thing) || (side.way[2] > 0 && thing.name.startsWith('own hill')), shade, () => {
        gl.setRenderTarget(target)
        gl.clear()
        gl.render(scene, camera)
      })
    })
}
