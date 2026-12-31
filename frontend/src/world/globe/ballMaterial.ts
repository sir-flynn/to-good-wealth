import { MeshStandardMaterial, type Texture } from 'three'
import { uniforms } from '../../environment/atmosphere'
import { wetGlobe } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'
import { addToShader, patchShader } from '../../scene/patchShader'
import { ENAMEL, RELIEF } from './enamel'

export interface WorldPictures { look: Texture; lie: Texture; cloud: Texture | null; /** How steep a slope the picture of slopes can hold. */ steep: number }

const FRAGMENT_HEAD = /* glsl */ `
varying vec3 vE;varying vec2 vW;
uniform sampler2D look,lie,cloud;uniform mat3 normalMatrix;uniform float lamps;
${ENAMEL}
float gMetal,gRough,gLamp;vec2 gSlope;`

const colours = (steep: number) => /* glsl */ `
vec4 K=texture2D(look,vW);
gSlope=texture2D(lie,vW).rg*2.-1.00392;gSlope*=inversesqrt(max(.06,1.-dot(gSlope,gSlope)))/${steep.toFixed(1)}*${(RELIEF * 1.3).toFixed(1)};
float wet=wetness(K.a),wide=fwidth(K.a);gLamp=max(0.,1.-2.*K.a);
float wire=(1.-smoothstep(0.,1.,abs(K.a-.75)/max(.03,wide*1.6)))*step(.002,wide);wire=max(wire,.6*lines(vW,dFdx(vW),dFdy(vW)));
float puff=smoothstep(.16,1.,texture2D(cloud,vW).r);
diffuseColor.rgb=enamel(lin3(K.rgb)*(1.-.25*smoothstep(.2,1.,texture2D(cloud,vW+vec2(-.0035,.002)).r)),wet,length(gSlope)*1.3,wire,gMetal,gRough);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.45,.6),puff*CLOUD*(1.-wire));gMetal*=1.-puff*CLOUD;`

const SLOPES = /* glsl */ `
vec3 oE=normalize(vE),oX=normalize(vec3(oE.z,0.,-oE.x)+vec3(1e-5,0.,0.)),oY=cross(oE,oX);
normal=normalize(normalMatrix*(oE-(oX*gSlope.x+oY*gSlope.y)));`

// the cities are lit with the lamps of the terrace; the rest is the light that enamel sends back from within
const GLOW = /* glsl */ `
totalEmissiveRadiance+=vec3(1.,.52,.2)*gLamp*gLamp*2.2*lamps+diffuseColor.rgb*(1.-gMetal)*vec3(.5,.42,.6)*(.10+.22*max(0.,normalize(vE*mat3(viewMatrix)*normalMatrix).y));`

/** Enamel, brass and city lamps, from the map of the whole world. It takes rain like everything else on the terrace. */
export function createBallMaterial({ look, lie, cloud, steep }: WorldPictures): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.4, metalness: 0 })
  material.customProgramCacheKey = () => 'enamel'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { look: { value: look }, lie: { value: lie }, cloud: { value: cloud }, lamps: uniforms.lamps })
    shader.vertexShader = addToShader(shader.vertexShader, '#include <common>', 'varying vec3 vE;varying vec2 vW;')
    shader.vertexShader = addToShader(shader.vertexShader, '#include <begin_vertex>', 'vE=position;vW=uv;')
    let fragment = addToShader(shader.fragmentShader, '#include <common>', FRAGMENT_HEAD)
    fragment = patchShader(fragment, '#include <map_fragment>', colours(steep))
    fragment = patchShader(fragment, '#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
    fragment = patchShader(fragment, '#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
    fragment = patchShader(fragment, '#include <normal_fragment_maps>', SLOPES)
    shader.fragmentShader = patchShader(fragment, '#include <emissivemap_fragment>', GLOW)
  }
  return wetten(material, wetGlobe)
}
