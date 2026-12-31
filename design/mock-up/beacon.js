// One soft shaft of light from the sky over the place that has changed: it lands, opens, holds and closes in 1.8 seconds.
import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, PointLight, ShaderMaterial } from 'three'
import { soft } from './rig.js'
export const BEACON_SECONDS = 1.8

/** `wide` at the foot and `high`, in the scene's units. `power` is the light it throws on what stands near. */
export function createBeacon(scene, { wide = 1.1, high = 14, power = 20, strength = 1, gain = 1.15, core = 0, reach = 2.8 } = {}) {
  const group = new Group(), U = { uOpen: { value: 0 }, uFall: { value: 0 }, uOn: { value: 0 }, uTime: { value: 0 }, uRing: { value: 0 }, uGain: { value: gain }, uCore: { value: core }, uReach: { value: reach } }
  group.name = 'beacon'; group.visible = false
  const look = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, side: DoubleSide, fog: false, uniforms: U }
  const shaft = new Mesh(new CylinderGeometry(0.72, 0.5, 1, 48, 1, true).translate(0, 0.5, 0), new ShaderMaterial({ ...look,
    vertexShader: `uniform float uOpen;varying float vY;varying vec3 vN;varying vec3 vV;varying float vA;
      void main(){vY=position.y;vA=uv.x*6.28318;vec3 p=position;p.xz*=mix(.045,1.,uOpen);vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float uOpen,uFall,uOn,uTime,uGain,uCore;varying float vY,vA;varying vec3 vN,vV;
      void main(){float e=abs(dot(normalize(vN),normalize(vV)));float edge=pow(e,2.4);float rays=.82+.18*sin(vA*7.+uTime*.7)*sin(vA*13.-uTime*.5);
        float tall=pow(1.-vY,.8)*smoothstep(0.,.015,vY)*step(1.-vY,uFall);float tip=smoothstep(.12,0.,abs(1.-vY-uFall))*(1.-uOpen)*.6;
        float a=edge*mix(1.,rays,uOpen)*(tall*mix(1.,.42,uOpen)+tip*edge)*uOn;vec3 c=mix(vec3(1.,.4,.1),vec3(1.,.62,.28),e*e);
        // over a building it is a column: a clear edge, a bright heart, and as strong at the ground as in the sky
        if(uCore>0.){float body=.13*smoothstep(0.,.45,e)+.17*pow(e,3.)+.3*pow(e,12.);float down=step(1.-vY,uFall)*smoothstep(1.,.55,vY)*(1.+.4*smoothstep(.04,0.,vY));a=(body*mix(1.6,1.,uOpen)*down+tip*edge)*mix(.97,1.03,rays)*uOn;c=mix(vec3(1.,.58,.24),vec3(1.,.86,.62),smoothstep(.55,1.,e));}gl_FragColor=vec4(c*a*uGain,min(.8,a*.75));}` }))
  const pool = new Mesh(new PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new ShaderMaterial({ ...look, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uOpen,uOn,uRing,uGain,uReach;varying vec2 vQ;void main(){float d=length(vQ);float r=mix(.5,uReach,uRing);float ring=smoothstep(.16,0.,abs(d-r))*(1.-uRing)*step(.001,uRing);float glow=exp(-d*d*4.5)*.5*uOpen;float a=glow*uOn+ring*.55;gl_FragColor=vec4(vec3(1.,.6,.27)*a*uGain,a*.3);}` }))
  for (const m of [shaft, pool]) { m.frustumCulled = false; m.renderOrder = 20 }
  // always in the scene, so that no material has to be made again when it is lit
  const lamp = new PointLight('#ffb469', 0, wide * 7, 1.4)
  group.add(shaft, pool); scene.add(group, lamp)
  let size = [wide, high]
  return {
    group, held: 0,
    aim([x, y, z], w = wide, h = high, far = reach) { U.uReach.value = far; size = [w, h]; group.position.set(x, y, z); shaft.scale.set(w, h, w); pool.scale.set(w, 1, w); pool.position.y = w * 0.02; lamp.position.set(x, y + w * 0.9, z); lamp.distance = w * 7 },
    /** `s` seconds since it began; `still` fades in place instead. */
    show(s, still = false) {
      const t = Math.min(s, BEACON_SECONDS); group.visible = s >= 0 && s < BEACON_SECONDS
      const close = 1 - soft(1.3, 1.8, t), fade = still ? soft(0, 0.3, t) * close : close
      U.uFall.value = still ? 1.2 : soft(0, 0.3, t) * 1.2; U.uOpen.value = still ? 1 : soft(0.26, 0.72, t) * (0.25 + 0.75 * close); U.uOn.value = fade * strength; U.uTime.value = t; this.held = group.visible ? U.uOpen.value * fade : 0; U.uRing.value = still ? 0 : Math.min(1, Math.max(0, (t - 0.62) / 1.1))
      lamp.intensity = group.visible ? power * size[0] * U.uOpen.value * fade : 0
    },
  }
}
