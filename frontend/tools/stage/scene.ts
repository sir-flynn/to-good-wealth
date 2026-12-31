import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, CanvasTexture, Color, DataTexture, DirectionalLight, DoubleSide, Fog, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, type WebGLRenderer,
} from 'three'

/** A leaf with nothing round it, so that its edge is cut out by the shader. */
function leaf() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#5d7a3c'
  pen.ellipse(32, 32, 14, 30, 0.5, 0, Math.PI * 2)
  pen.fill()
  return Object.assign(new CanvasTexture(canvas), { colorSpace: SRGBColorSpace })
}

/** A soft round light, brightest in the middle. */
function glow() {
  const size = 32
  const dots = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const far = Math.hypot((i % size) - 15.5, Math.floor(i / size) - 15.5) / 16
    dots.set([255, 214, 150, 255 * Math.max(0, 1 - far) ** 2], i * 4)
  }
  return Object.assign(new DataTexture(dots, size, size), { colorSpace: SRGBColorSpace, needsUpdate: true })
}

/** What the world is made of, in small: lit stone with a shadow, haze, cut-out leaves, a glow added to the picture, glass, and a shader of our own. */
export function smallScene(aspect: number) {
  const scene = new Scene()
  scene.background = new Color('#4a3a68')
  scene.fog = new Fog('#a26b97', 4, 16)
  const sun = new DirectionalLight('#ffd0a0', 5)
  sun.position.set(-3, 5, 2)
  sun.castShadow = true
  const ground = new Mesh(new PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#b9a48c', roughness: 0.9 }))
  ground.receiveShadow = true
  const ball = new Mesh(new SphereGeometry(0.8, 48, 32).translate(0, 0.8, 0), new MeshStandardMaterial({ color: '#c0503f', roughness: 0.3 }))
  ball.castShadow = true
  scene.add(new AmbientLight('#8070b0', 1.2), sun, ground, ball)

  const leaves = new MeshStandardMaterial({ map: leaf(), alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide })
  for (let i = 0; i < 24; i++) {
    const one = new Mesh(new PlaneGeometry(0.7, 0.7), leaves)
    one.position.set(-2.6 + (i % 6) * 0.35, 0.4 + (i % 4) * 0.4, -1 + (i % 5) * 0.3)
    one.rotation.set(i, i * 2, i * 3)
    scene.add(one)
  }
  const light = new Sprite(new SpriteMaterial({ map: glow(), blending: AdditiveBlending, depthWrite: false, color: new Color(3, 2.4, 1.6) }))
  light.position.set(1.4, 1.5, 0.6)
  light.scale.setScalar(2.4)
  const glass = new Mesh(new PlaneGeometry(1.4, 1.8), new MeshBasicMaterial({ color: '#9fd0ff', transparent: true, opacity: 0.35 }))
  glass.position.set(1.7, 0.9, 0.9)
  const own = new Mesh(new PlaneGeometry(0.8, 0.8), new ShaderMaterial({
    vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; void main() { gl_FragColor = vec4(q * 1.6, .3, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }))
  own.position.set(-0.4, 2.2, 0)
  scene.add(light, glass, own)

  const camera = new PerspectiveCamera(44, aspect, 0.1, 60)
  camera.position.set(0.6, 2, 6)
  camera.lookAt(0, 1, 0)
  return { scene, camera }
}

/** A ball by itself, with nothing at all round it: what a planet laid over a place looks like. */
export function loneBall(aspect: number) {
  const scene = new Scene()
  const sun = new DirectionalLight('#ffffff', 3)
  sun.position.set(2, 2, 3)
  scene.add(sun, new AmbientLight('#8090ff', 1), new Mesh(new SphereGeometry(1, 64, 48), new MeshStandardMaterial({ color: '#2f7fd0' })))
  const camera = new PerspectiveCamera(44, aspect, 0.1, 60)
  camera.position.z = 4
  return { scene, camera }
}

export function likeTheGame(gl: WebGLRenderer) {
  gl.toneMapping = ACESFilmicToneMapping
  gl.toneMappingExposure = 1.1
  gl.shadowMap.enabled = true
  gl.shadowMap.type = PCFShadowMap
}
