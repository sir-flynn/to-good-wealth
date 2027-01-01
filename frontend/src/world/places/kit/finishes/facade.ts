import { Color, MeshStandardMaterial, Vector4 } from 'three'
import { finish, NOISE, type Shared } from './patch'

/** What the houses of a country have: the share with shutters and their colour, how pale the frames of windows are, and the share of tall houses with a shop below. */
export interface FacadeStyle { shutters?: { colour: string; share: number }; trim?: string; shops?: number; /** Dressed stone: a cornice at its top, a plainer foot, and narrow windows set deep. */ dressed?: true }

/** None of a thing. A Vector4 made without numbers has a last one of 1, which here would be all of it, in black. */
const none = () => new Vector4(0, 0, 0, 0)

export const styled = ({ shutters, trim, shops = 0, dressed }: FacadeStyle = {}) => ({
  uShutter: { value: shutters ? new Vector4(...new Color(shutters.colour).toArray(), shutters.share) : none() }, uTrim: { value: trim ? new Vector4(...new Color(trim).toArray(), 1) : none() }, uShops: { value: shops }, uDressed: { value: dressed ? 1 : 0 },
})

/**
 * A plain wall with rows of windows painted on it, for whole towns. `cell` says how wide a bay is, how high a storey and how many there are,
 * and what sets this wall apart. Windows too small to be told apart melt into the colour they have between them, so that nothing flickers.
 */
export const facade = (uniforms: Pick<Shared, 'uLit' | 'uShare' | 'uSky' | 'uShutter' | 'uTrim' | 'uShops' | 'uDressed'>) => finish('facade', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.92 }), {
  uniforms,
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;attribute vec4 cell;varying vec2 vM;varying vec4 vCell;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vCell=cell;',
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit,uShare,uShops,uDressed;uniform vec3 uSky;uniform vec4 uShutter,uTrim;varying vec2 vM;varying vec4 vCell;${NOISE}float gW;vec2 gId;float gFar,gOwn;`,
    '#include <color_fragment>': `#include <color_fragment>\n{gOwn=floor(vCell.w*8.+.5)/8.;float s=vn(vec2(vM.x*.9,vM.y*.16)+gOwn)*.6+vn(vM*.5)*.4;float soft=clamp(1.-fwidth(vM.x)*7.,0.,1.);
      diffuseColor.rgb*=(.86+.24*s)*mix(1.,.86+.28*h21(floor(vM*vec2(5.,9.))),soft*.5)*mix(1.,.8+.2*smoothstep(0.,1.6,vM.y),step(.5,vCell.z));
      {float stone=uDressed*step(1.5,vCell.z),up=vM.y-vCell.y*vCell.z,foot=vM.y-vCell.y,b=fwidth(vM.y)+.01;
        float ledge=clamp(.5+(up+.1)/b,0.,1.),under=clamp(.5+(up+.75)/b,0.,1.)*(1.-ledge),line=clamp(.5-(abs(foot)-.17)/b,0.,1.);diffuseColor.rgb*=1.+stone*(.12*ledge-.34*under+.1*line-.12*clamp(.5-foot/b,0.,1.)*(.6+.4*step(.14,fract(vM.y*1.6))));}
      gW=0.;gFar=0.;gId=vec2(0.);
      if(vCell.z>.5&&vM.y>0.&&vM.y<vCell.y*vCell.z){vec2 c=vM/vCell.xy;gId=floor(c);vec2 p=(fract(c)-vec2(.5,.52))*vCell.xy;float street=step(gId.y,.5)*step(1.5,vCell.z);
        float shop=step(gId.y,.5)*step(1.5,vCell.z)*step(h21(vec2(gOwn,3.)),uShops);street=max(street,shop);
        vec2 half_=mix(vec2(min(.62+.5*street,vCell.x*.33),min(.84+.12*street,vCell.y*.32))*mix(vec2(1.),vec2(.82,1.05),uDressed),vec2(vCell.x*.43,vCell.y*.36),shop);p.y+=shop*vCell.y*.1;vec2 a=fwidth(vM)+.001;vec2 d=abs(p)-half_;
        float hole=clamp(.5-d.x/a.x,0.,1.)*clamp(.5-d.y/a.y,0.,1.);float edge=clamp(.5-(d.x-.13)/a.x,0.,1.)*clamp(.5-(d.y-.13)/a.y,0.,1.);
        gFar=clamp(max(a.x/vCell.x,a.y/vCell.y)*2.4-.6,0.,1.);float all=4.*half_.x*half_.y/(vCell.x*vCell.y);
        float bars=max(clamp(.5-(abs(p.x)-.03)/a.x,0.,1.),clamp(.5-(abs(p.y)-.03)/a.y,0.,1.))*clamp(1.-a.x*9.,0.,1.);
        diffuseColor.rgb*=1.+.16*(edge-hole)*(1.-gFar);diffuseColor.rgb=mix(diffuseColor.rgb,uTrim.rgb,uTrim.a*(edge-hole)*(1.-gFar));
        {float shut=step(h21(vec2(gOwn,7.)),uShutter.a)*(1.-shop)*(1.-gFar);float x=abs(p.x)-half_.x;float w=min(.42,vCell.x*.5-half_.x-.04);float leaf=clamp(.5-(abs(x-w*.5-.03)-w*.5)/a.x,0.,1.)*clamp(.5-d.y/a.y,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,uShutter.rgb*(.8+.3*clamp(abs(fract(p.y*11.)-.5)*4.-.6,0.,1.)*clamp(1.-a.y*9.,0.,1.)+.12*(1.-clamp(1.-a.y*9.,0.,1.))),leaf*shut);}
        if(shop>.5){float sign=clamp(.5-(abs(p.y-half_.y-.22)-.17)/a.y,0.,1.)*(1.-gFar);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.08,.07),vec3(.32,.07,.05),h21(vec2(gOwn,gId.x*.37)))+.04,sign);}gW=mix(hole*(1.-bars*.75),all,gFar);
        vec3 glass=mix(vec3(.02,.024,.03),uSky*.2,.3+.5*h21(gId+gOwn));diffuseColor.rgb=mix(diffuseColor.rgb,glass,gW*.93);}}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,gW*(1.-gFar));',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float r=h21(gId*vec2(1.7,3.1)+gOwn);float share=uShare*(gId.y<.5&&vCell.z>1.5?1.5:1.);float on=mix(step(r,share),share,gFar);
      vec3 warm=mix(vec3(1.,.38,.1),vec3(1.,.55,.24),h21(gId+gOwn*3.));totalEmissiveRadiance+=warm*on*gW*uLit*(.3+.4*h21(gId.yx+gOwn));}`,
  },
})
