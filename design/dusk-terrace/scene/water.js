import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
export function still(w, h) {
  const m = new Reflector(new THREE.CircleGeometry(1400, 160), {
    textureWidth: w, textureHeight: h, multisample: 4, clipBias: .002,
    shader: {
      name: 'StillWater',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix*vec4(position,1.); w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec4 u; varying vec3 w;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float hgt(vec2 p){ return n(p*vec2(.7,1.6))*.6 + n(p*vec2(2.1,4.3)+9.)*.3 + n(p*vec2(5.,9.)+3.)*.1; }
        void main(){
          vec3 v = normalize(cameraPosition - w); float dist = length(cameraPosition - w);
          vec2 e = vec2(.03,0.); float c0 = hgt(w.xz);
          vec2 s = vec2(hgt(w.xz+e.xy)-c0, hgt(w.xz+e.yx)-c0)/e.x;
          vec2 q = u.xy/u.w + s*.0006;
          vec3 r = vec3(0.); float t = 0.;
          for(int i=-3;i<=3;i++){ float k = 1.-abs(float(i))*.22; r += texture2D(tDiffuse, q+vec2(0., float(i)*.0016)).rgb*k; t += k; }
          r /= t;
          float f = .30 + .70*pow(1.-max(v.y,0.), 3.);
          vec3 deep = vec3(.030,.012,.044);
          vec3 c = mix(deep, r, f); gl_FragColor = vec4(mix(c, vec3(.24,.10,.215), smoothstep(120.,700.,dist)*.45), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  m.rotation.x = -Math.PI / 2
  return m
}
