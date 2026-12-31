import { MeshStandardMaterial } from 'three'
import { finish, NOISE, type Shared } from './patch'

/**
 * A plain wall with rows of windows painted on it, for whole towns. `cell` says how wide a bay is, how high a storey and how many there are,
 * and what sets this wall apart. Windows too small to be told apart melt into the colour they have between them, so that nothing flickers.
 */
export const facade = (uniforms: Pick<Shared, 'uLit' | 'uShare' | 'uSky'>) => finish('facade', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.92 }), {
  uniforms,
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;attribute vec4 cell;varying vec2 vM;varying vec4 vCell;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vCell=cell;',
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit,uShare;uniform vec3 uSky;varying vec2 vM;varying vec4 vCell;${NOISE}float gW;vec2 gId;float gFar;`,
    '#include <color_fragment>': `#include <color_fragment>\n{float s=vn(vec2(vM.x*.9,vM.y*.16)+vCell.w)*.6+vn(vM*.5)*.4;float soft=clamp(1.-fwidth(vM.x)*7.,0.,1.);
      diffuseColor.rgb*=(.86+.24*s)*mix(1.,.86+.28*h21(floor(vM*vec2(5.,9.))),soft*.5)*mix(1.,.8+.2*smoothstep(0.,1.6,vM.y),step(.5,vCell.z));
      gW=0.;gFar=0.;gId=vec2(0.);
      if(vCell.z>.5&&vM.y>0.&&vM.y<vCell.y*vCell.z){vec2 c=vM/vCell.xy;gId=floor(c);vec2 p=(fract(c)-vec2(.5,.52))*vCell.xy;float street=step(gId.y,.5)*step(1.5,vCell.z);
        vec2 half_=vec2(min(.62+.5*street,vCell.x*.33),min(.84+.12*street,vCell.y*.32));vec2 a=fwidth(vM)+.001;vec2 d=abs(p)-half_;
        float hole=clamp(.5-d.x/a.x,0.,1.)*clamp(.5-d.y/a.y,0.,1.);float edge=clamp(.5-(d.x-.13)/a.x,0.,1.)*clamp(.5-(d.y-.13)/a.y,0.,1.);
        gFar=clamp(max(a.x/vCell.x,a.y/vCell.y)*2.4-.6,0.,1.);float all=4.*half_.x*half_.y/(vCell.x*vCell.y);
        float bars=max(clamp(.5-(abs(p.x)-.03)/a.x,0.,1.),clamp(.5-(abs(p.y)-.03)/a.y,0.,1.))*clamp(1.-a.x*9.,0.,1.);
        diffuseColor.rgb*=1.+.16*(edge-hole)*(1.-gFar);gW=mix(hole*(1.-bars*.75),all,gFar);
        vec3 glass=mix(vec3(.02,.024,.03),uSky*.2,.3+.5*h21(gId+vCell.w));diffuseColor.rgb=mix(diffuseColor.rgb,glass,gW*.93);}}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,gW*(1.-gFar));',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float r=h21(gId*vec2(1.7,3.1)+vCell.w);float share=uShare*(gId.y<.5&&vCell.z>1.5?1.5:1.);float on=mix(step(r,share),share,gFar);
      vec3 warm=mix(vec3(1.,.38,.1),vec3(1.,.55,.24),h21(gId+vCell.w*3.));totalEmissiveRadiance+=warm*on*gW*uLit*(.3+.4*h21(gId.yx+vCell.w));}`,
  },
})
