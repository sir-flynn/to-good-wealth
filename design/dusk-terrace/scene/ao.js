import * as THREE from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const common = `varying vec2 u; uniform sampler2D tN, tD; uniform mat4 P, IP;
  vec3 pos(vec2 q){ vec4 p = IP*vec4(vec3(q, texture2D(tD, q).x)*2.-1., 1.); return p.xyz/p.w; }`
// screen space ambient occlusion: 24 hemisphere taps, bilateral blur, tinted multiply
export class AOPass extends Pass {
  constructor(scene, cam, w, h, radius = .5) {
    super(); Object.assign(this, { scene, cam })
    this.n = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) })
    this.a = new THREE.WebGLRenderTarget(w, h); this.b = new THREE.WebGLRenderTarget(w, h)
    this.nm = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })
    const U = { tN: { value: this.n.texture }, tD: { value: this.n.depthTexture }, P: { value: cam.projectionMatrix }, IP: { value: cam.projectionMatrixInverse } }
    const mk = (uniforms, body) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: vs, fragmentShader: common + body, depthTest: false }))
    this.ao = mk({ R: { value: radius } }, `uniform float R;
      float h(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
      void main(){ if(texture2D(tD,u).x > .99999){ gl_FragColor = vec4(1.); return; }
        vec3 p = pos(u), n = normalize(texture2D(tN,u).xyz*2.-1.), t = normalize(abs(n.y)<.9 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0))), b = cross(n,t);
        float o = 0., rot = h(gl_FragCoord.xy)*6.2832;
        for(int i=0;i<24;i++){ float f = (float(i)+.5)/24., a = float(i)*2.39996+rot, r = sqrt(f);
          vec3 d = (t*cos(a)+b*sin(a))*r + n*sqrt(1.-f); vec3 s = p + n*.012 + d*R*(.08+.92*fract(float(i)*.618+h(gl_FragCoord.yx)));
          vec4 c = P*vec4(s,1.); vec2 q = c.xy/c.w*.5+.5; float z = pos(q).z;
          o += step(s.z+.008, z)*smoothstep(0.,1.,R/abs(p.z-z)); }
        gl_FragColor = vec4(vec3(1.-o/24.), 1.); }`)
    this.blur = mk({ tA: { value: null }, dir: { value: new THREE.Vector2() } }, `uniform sampler2D tA; uniform vec2 dir;
      void main(){ float z = pos(u).z, s = 0., w = 0.; vec3 n = texture2D(tN,u).xyz;
        for(int i=-6;i<=6;i++){ vec2 q = u+dir*float(i); float k = exp(-float(i*i)/18.)*exp(-abs(pos(q).z-z)*6.)*pow(max(0.,1.-distance(n, texture2D(tN,q).xyz)*2.),2.); s += texture2D(tA,q).x*k; w += k; }
        gl_FragColor = vec4(vec3(s/max(w,1e-4)),1.); }`)
    this.mix = mk({ tA: { value: null }, tC: { value: null } }, `uniform sampler2D tA, tC;
      void main(){ vec4 c = texture2D(tC,u); float a = pow(texture2D(tA,u).x, 1.5); float lum = dot(c.rgb, vec3(.3,.6,.1));
        gl_FragColor = vec4(c.rgb*mix(mix(vec3(.16,.08,.24), vec3(1.), a), vec3(1.), smoothstep(1.2,2.5,lum)), 1.); }`)
  }
  render(r, write, read) {
    const off = []; this.scene.traverse(o => { if (o.isMesh && o.visible && (o.material.transparent || o.material.isShaderMaterial || o.material.alphaTest || o.material.isMeshBasicMaterial)) { o.visible = false; off.push(o) } })
    this.scene.overrideMaterial = this.nm; r.setRenderTarget(this.n); r.setClearColor(0x8080ff, 1); r.clear(); r.render(this.scene, this.cam)
    this.scene.overrideMaterial = null; off.forEach(o => (o.visible = true))
    r.setRenderTarget(this.a); this.ao.render(r)
    const B = this.blur.material.uniforms, w = this.a.width, h = this.a.height
    for (const [from, to, x, y] of [[this.a, this.b, 1 / w, 0], [this.b, this.a, 0, 1 / h]]) { B.tA.value = from.texture; B.dir.value.set(x, y); r.setRenderTarget(to); this.blur.render(r) }
    this.mix.material.uniforms.tA.value = this.a.texture; this.mix.material.uniforms.tC.value = read.texture
    r.setRenderTarget(this.renderToScreen ? null : write); this.mix.render(r)
  }
}
