import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { NOISE } from '../kit/finishes/patch'
import type { Light } from './moods'

/** The sky with its clouds, worked out dot by dot. It may be drawn in more than one scene. */
export function createDome(radius: number) {
  const colour = () => ({ value: new Color() })
  const uniforms = { top: colour(), mid: colour(), low: colour(), cloud: colour(), glow: colour(), sun: { value: new Vector3() }, cloudy: { value: 0 } }
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform vec3 top,mid,low,cloud,glow,sun;uniform float cloudy;${NOISE}
      float drift(vec2 p){float f=0.,g=.5;for(int i=0;i<6;i++){f+=g*vn(p);p=p*2.03+7.1;g*=.5;}return f;}
      void main(){vec3 v=normalize(vD);float h=max(v.y,0.);vec3 rose=mix(low,mid,.55)*vec3(1.12,.92,.95);
        vec3 c=mix(low,rose,smoothstep(0.,.10,h));c=mix(c,mid,smoothstep(.07,.26,h));c=mix(c,top,smoothstep(.18,.72,h));
        float q=max(dot(v,sun),0.);c+=glow*(.22*pow(q,6.)+.5*pow(q,60.));
        vec2 p=v.xz/(h+.16)*1.25+vec2(3.,1.);float f=drift(p),l=drift(p+sun.xz*.12);float cl=smoothstep(cloudy,cloudy+.2,f)*smoothstep(.0,.1,h);
        c=mix(c,cloud*(.74+.9*clamp(f-l+.12,0.,.4)+.12*q),cl*.85);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const shape = new SphereGeometry(radius, 32, 20)
  return {
    /** A dome of its own for each scene. */
    hang() {
      const dome = new Mesh(shape, material)
      dome.name = 'sky'
      dome.renderOrder = 4 // after all that hides it: see assemble.ts
      return dome
    },
    light({ top, mid, low, cloud, sun, from, cloudy }: Light) {
      uniforms.top.value.set(top)
      uniforms.mid.value.set(mid)
      uniforms.low.value.set(low)
      uniforms.cloud.value.set(cloud)
      uniforms.glow.value.set(sun)
      uniforms.sun.value.set(...from).normalize()
      uniforms.cloudy.value = cloudy
    },
    dispose() {
      shape.dispose()
      material.dispose()
    },
  }
}
