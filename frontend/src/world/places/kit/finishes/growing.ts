import { DoubleSide, MeshStandardMaterial, type Texture } from 'three'
import { COLUMNS, DENSE, ROWS, SHEET, THICK } from '../plants/leafSheet'
import { RED, STEPS } from '../../light/sight'
import { finish, NOISE } from './patch'

/** Everything that grows. A leaf is lit as the crown it belongs to, from whichever side it is seen. A tree in the way of the lens melts away. */
export const leaves = (map: Texture) => finish('leaves', new MeshStandardMaterial({
  map, alphaTest: 0.42, alphaToCoverage: true, vertexColors: true, roughness: 0.82, side: DoubleSide, envMapIntensity: 0.85,
}), {
  vertex: {
    '#include <common>': '#include <common>\nvarying float vGone;',
    // how far gone a tree is comes with its colour: see light/sight.ts
    '#include <color_vertex>': `#include <color_vertex>\nvGone=0.;\n#ifdef USE_INSTANCING_COLOR\nvGone=floor(instanceColor.x/${RED}.)/${STEPS}.;if(vGone>0.)vColor.x*=mod(instanceColor.x,${RED}.)/instanceColor.x;\n#endif`,
  },
  fragment: {
    '#include <common>': '#include <common>\nvarying float vGone;',
    // far off, small leaves would melt away; their edges are kept, and the empty part of the sheet never darkens them
    '#include <map_fragment>': `if(vGone>.01&&vGone>=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;vec4 leafy=texture2D(map,vMapUv);vec2 dots=vMapUv*vec2(${SHEET.width}.,${SHEET.height}.);float lod=max(0.,log2(max(length(dFdx(dots)),length(dFdy(dots)))));
      leafy.rgb/=max(leafy.a,.05);leafy.a=min(1.,leafy.a*(1.+lod*.24));
      // the solid heart of a crown ends in leaves too: where it turns away from the eye only its foremost ones are left, or its bare shape would show between the sprays
      float cell=floor(vMapUv.x*${COLUMNS}.)+${COLUMNS}.*floor((1.-vMapUv.y)*${ROWS}.);
      if(cell==${DENSE}.||cell==${THICK}.){float gaze=abs(dot(normalize(vNormal),normalize(vViewPosition)));if(gaze<mix(.66,.14,smoothstep(.1,.42,leafy.g)))discard;}
      float green=smoothstep(1.5,2.4,leafy.g/max(.004,leafy.r));diffuseColor*=leafy;`,
    // the leaves between flowers are green on the sheet already, and take no colour from them
    '#include <color_fragment>': '#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\ndiffuseColor.rgb*=mix(vColor.rgb,vec3(1.),green);\n#endif',
    '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
  },
})

/** A clipped hedge: leaves a few centimetres long that lie this way and that, one over another, with dark between them. Far off they melt into clumps. */
export const hedge = () => finish('hedge', new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.55 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}
      // the topmost leaf over a spot: how far from its middle, its own number, and how far up it lies
      vec3 leafAt(vec2 p){vec2 i=floor(p),f=fract(p);vec3 top=vec3(1.,0.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float n=h21(c),a=n*6.283;
        vec2 d=g+vec2(h21(c+3.7),h21(c+9.1))-f;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/vec2(.95,.46);float far=length(d),up=h21(c+17.3);if(far<1.&&up>top.z)top=vec3(far,n,up);}return top;}
      vec3 gLeaf;float gNear;`,
    '#include <color_fragment>': `#include <color_fragment>
      {float a=max(length(dFdx(vM)),length(dFdy(vM)));gNear=clamp(1.5-a*26.,0.,1.);gLeaf=gNear>0.?leafAt(vM*21.):vec3(.5);
      float leaf=gLeaf.z>0.?(.5+.75*gLeaf.z)*(1.12-.3*gLeaf.x):.2;float clump=.66+.42*vn(vM*2.3)+.34*vn(vM*vec2(7.,6.)+5.)+.3*(vn(vM*17.)-.5)*clamp(1.4-a*14.,0.,1.);
      diffuseColor.rgb*=clump*mix(.86,leaf,gNear)*mix(.62,1.,smoothstep(-.05,.45,vM.y));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.15,1.2,.8),gNear*step(.8,gLeaf.y)*.7);}`,
    '#include <normal_fragment_maps>': `normal=normalize(normal+(vec3(h21(gLeaf.yz+.31),h21(gLeaf.zy+.77),h21(gLeaf.yy+.53))-.5)*1.15*gNear*step(.001,gLeaf.z)+(vec3(vn(vM*5.),vn(vM.yx*5.+9.),vn(vM*6.+31.))-.5)*.7);`,
  },
})

export const trunk = () => new MeshStandardMaterial({ color: '#6a5c4b', roughness: 0.9 })
