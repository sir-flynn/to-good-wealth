import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { AOPass } from './ao.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { skyDome, mountains } from './sky.js'
import { still } from './water.js'
import { buildBoard, place, RINGS } from './board.js'
import { buildGlobe } from './globe.js'
import { buildHouse, palm, agave } from './house.js'
import { buildYacht } from './yacht.js'
import { car } from './pieces.js'

const GRADE = {
  uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c = texture2D(tDiffuse, u).rgb; float l = dot(c, vec3(.3,.59,.11));
    c = mix(vec3(l), c, 1.02); c = mix(c, c*c*(3.-2.*c), .62); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)*.007; gl_FragColor = vec4(c, 1.); }`,
}
const q = new URLSearchParams(location.search), num = (k, d) => +(q.get(k) ?? d)
const W = innerWidth, H = innerHeight, dpr = devicePixelRatio
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
renderer.setPixelRatio(dpr); renderer.setSize(W, H); document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = num('exp', 1.8)
const scene = new THREE.Scene()

const sky = new THREE.Scene(); sky.add(skyDome(1.6, 40))
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(sky, .02).texture; scene.environmentIntensity = num('env', .5)
scene.add(skyDome(.66), mountains(), still(W * dpr, H * dpr))

const active = { ring: 'inner', i: 2 }
scene.add(buildBoard(active))
const globe = await buildGlobe(); globe.position.set(0, -.05, 1.0); globe.scale.setScalar(.74); scene.add(globe)
const house = buildHouse(); house.position.set(-.6, 0, -6.75); scene.add(house)
for (const [x, z, h] of [[6.35, -8.2, 2.5], [5.2, -11.4, 3.5], [-6.9, -11.3, 3.1]]) { const p = palm(h); p.position.set(x, .3, z); scene.add(p) }
for (const [x, z, s] of [[5.75, -7.1, .34], [5.3, -7.3, .24], [5.8, -7.6, .22], [-7.0, -8.7, .3], [-6.95, -9.2, .22]]) { const a = agave(s); a.position.set(x, .36, z); scene.add(a) }
const yacht = buildYacht(num('yl', 11.6)); yacht.position.set(num('yx', 16.3), 0, num('yz', -10.2)); yacht.rotation.y = num('yr', 2.75); scene.add(yacht)

const park = (color, ring, i) => {
  const R = RINGS[ring], s = place(i, R.nx, R.nz, R.p), c = car(color), off = -R.p * (ring === 'outer' ? .25 : .19)
  c.scale.setScalar(1.24); c.position.set(s.x + s.out[0] * off, R.y, s.z + s.out[1] * off); c.rotation.y = s.yaw; scene.add(c)
}
park('#fbf4ee', 'inner', 2); park('#9db4ae', 'inner', 5); park('#ee9aa0', 'outer', 11)

const key = new THREE.DirectionalLight('#e9b6d0', num('key', 3)); key.position.set(-9, 11, -10); key.castShadow = true
key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .05
Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 }); scene.add(key)
const fill = new THREE.DirectionalLight('#bba0cc', num('fill', 1.1)); fill.position.set(6, 9, 12); scene.add(fill)

const cam = new THREE.PerspectiveCamera(num('fov', 44), W / H, .5, 3000), az = num('az', -24) * Math.PI / 180, el = num('el', 22.6) * Math.PI / 180, D = num('d', 22.7)
const tx = num('tx', 0), tz = num('tz', -1.5)
cam.position.set(tx + Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, tz + Math.cos(az) * Math.cos(el) * D); cam.lookAt(tx, 0, tz)
cam.setViewOffset(W, H, num('ox', 236), num('oy', -84), W, H)

const rt = new THREE.WebGLRenderTarget(W * dpr, H * dpr, { type: THREE.HalfFloatType, samples: 4 })
const comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, cam))
if (num('ao', 1)) {
  comp.addPass(new AOPass(scene, cam, W * dpr, H * dpr))
}
comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), num('bloom', .18), .55, 1.0)); comp.addPass(new OutputPass()); comp.addPass(new SMAAPass()); comp.addPass(new ShaderPass(GRADE))
await new Promise(ok => setTimeout(ok, 400)) // SMAA lookup textures decode
comp.render(); renderer.getContext().finish()
requestAnimationFrame(() => (window.done = true))
