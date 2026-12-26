import * as THREE from 'three'
export const GLOW = new THREE.Vector3(-.55, 0, -1).normalize()
export function skyDome(boost = 1, radius = 1500) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { g: { value: GLOW }, b: { value: boost } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 g; uniform float b; varying vec3 d;
      void main(){ vec3 n = normalize(d); float h = max(n.y, 0.); float a = dot(normalize(vec3(n.x,0.,n.z)+1e-5), g)*.5+.5;
        vec3 zen = vec3(.040,.018,.074), mid = vec3(.125,.048,.150), low = vec3(.36,.145,.31), hot = vec3(.98,.40,.34);
        vec3 c = mix(mid, zen, smoothstep(.12,.8,h));
        c = mix(mix(low, hot, pow(a,5.)*.75), c, smoothstep(-.02, .16+.16*a, h));
        c = mix(c, vec3(.10,.06,.16), smoothstep(0.,-.25,n.y));
        gl_FragColor = vec4(c*b, 1.); }`,
  })
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), m)
}
// eroded desert ridges: fine ridged noise, paler with haze towards the waterline
const hash = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v) }
const wave = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u }
const ridge = (x, oct) => { let s = 0, a = .55, k = 1; for (let i = 0; i < oct; i++) { s += a * (i ? 1 - Math.abs(wave(x * k + i * 31) * 2 - 1) : wave(x)); a *= .36; k *= 2.3 } return s }
export function mountains() {
  const g = new THREE.Group()
  for (const [dist, h, top, foot, k, ph] of [[1000, 46, '#6f4674', '#93608a', 5, 3], [840, 27, '#4f305f', '#714873', 6, 57], [690, 11, '#372350', '#4a2d5e', 8, 130]]) {
    const s = [], col = [], n = 2600, a0 = new THREE.Color(top), b0 = new THREE.Color(foot)
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2 + Math.PI, y = h * (.12 + Math.pow(ridge(a * k + ph, 6), 1.5))
      for (const t of [0, 1]) { s.push(Math.sin(a) * dist, t ? y : -4, -Math.cos(a) * dist); const c = t ? a0 : b0; col.push(c.r, c.g, c.b) }
    }
    const idx = []; for (let i = 0; i < n; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3)
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); b.setIndex(idx)
    g.add(new THREE.Mesh(b, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  }
  return g
}
