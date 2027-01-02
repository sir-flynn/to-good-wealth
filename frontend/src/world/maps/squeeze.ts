import {
  CompressedTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RED_GREEN_RGTC2_Format, RGBA_S3TC_DXT5_Format,
  RGBAIntegerFormat, ShaderMaterial, SRGBColorSpace, UnsignedIntType, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from 'three'
import type { Sheet } from './sheet'

/**
 * Packs a finished picture four times smaller on the card, in the block formats every desktop card reads. The card does the packing
 * itself: a worker takes ten seconds a map over it.
 */
const FRAGMENT = `precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D src;uniform int lod;uniform bool two,screen;out uvec4 o;
  vec4 px[16];
  // one channel: two ends and eight steps between them
  uvec2 single(int c){float lo=1.,hi=0.;for(int i=0;i<16;i++){lo=min(lo,px[i][c]);hi=max(hi,px[i][c]);}
    uint a=uint(hi*255.+.5),b=uint(lo*255.+.5);uvec2 r=uvec2(a|(b<<8),0u);if(a==b)return r;float A=float(a)/255.,B=float(b)/255.;
    for(int i=0;i<16;i++){int k=int(clamp((A-px[i][c])/(A-B),0.,1.)*7.+.5);uint q=k==0?0u:k==7?1u:uint(k+1);int at=16+i*3;if(at<32){r.x|=q<<at;if(at>29)r.y|=q>>(32-at);}else r.y|=q<<(at-32);}return r;}
  uint to565(vec3 c){uvec3 q=uvec3(clamp(c,0.,1.)*vec3(31.,63.,31.)+.5);return (q.r<<11)|(q.g<<5)|q.b;}
  vec3 of565(uint q){return vec3(float(q>>11)/31.,float((q>>5)&63u)/63.,float(q&31u)/31.);}
  // colours: the two ends of the line the sixteen dots lie along, and two steps between them
  uvec2 colours(){vec3 m=vec3(0.);for(int i=0;i<16;i++)m+=px[i].rgb/16.;mat3 C=mat3(0.);for(int i=0;i<16;i++){vec3 d=px[i].rgb-m;C+=outerProduct(d,d);}
    vec3 v=vec3(.6,.8,.4);for(int i=0;i<6;i++){v=C*v;float l=length(v);if(l<1e-9){v=vec3(.577);break;}v/=l;}
    float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float t=dot(px[i].rgb-m,v);lo=min(lo,t);hi=max(hi,t);}float in_=(hi-lo)/24.;
    uint a=to565(m+v*(hi-in_)),b=to565(m+v*(lo+in_));if(a<b){uint t=a;a=b;b=t;}if(a==b)return uvec2(a|(b<<16),0u);
    vec3 A=of565(a),d=of565(b)-A;float n=dot(d,d);uint bits=0u;for(int i=0;i<16;i++){int k=int(clamp(dot(px[i].rgb-A,d)/n,0.,1.)*3.+.5);bits|=(k==0?0u:k==3?1u:uint(k+1))<<(i*2);}return uvec2(a|(b<<16),bits);}
  // the card reads a painting as light, and blocks of one are kept as the screen's colours
  vec3 asScreen(vec3 c){return mix(c*12.92,pow(c,vec3(.4166667))*1.055-.055,step(vec3(.0031308),c));}
  void main(){ivec2 at=ivec2(gl_FragCoord.xy)*4,s=textureSize(src,lod)-1;for(int i=0;i<16;i++){px[i]=texelFetch(src,min(at+ivec2(i&3,i>>2),s),lod);if(screen)px[i].rgb=asScreen(px[i].rgb);}
    o=two?uvec4(single(0),single(1)):uvec4(single(3),colours());}`

export interface Squeezer {
  /** Before the first picture. */
  prepare(): Promise<void>
  /** Takes a drawn target with its smaller copies and gives back the squeezed picture, in the same kind of colours. The target is let go. */
  squeeze(target: WebGLRenderTarget, slopes: boolean): Promise<Texture>
  dispose(): void
}

export const canSqueeze = ({ extensions }: WebGLRenderer) =>
  extensions.has('WEBGL_compressed_texture_s3tc') && extensions.has('EXT_texture_compression_rgtc')

/** And whether it can read a painting that way: a picture kept in the screen's own colours. */
export const canSqueezePaintings = (gl: WebGLRenderer) => canSqueeze(gl) && gl.extensions.has('WEBGL_compressed_texture_s3tc_srgb')

export function createSqueezer(gl: WebGLRenderer, sheet: Sheet, breathe: () => Promise<void>): Squeezer {
  const uniforms = { src: { value: null as Texture | null }, lod: { value: 0 }, two: { value: false }, screen: { value: false } }
  const material = new ShaderMaterial({
    glslVersion: GLSL3, uniforms, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FRAGMENT,
    depthTest: false, depthWrite: false, toneMapped: false,
  })

  /** One size of the picture, a block of sixteen dots to each dot drawn. */
  async function blocks(target: WebGLRenderTarget, slopes: boolean, lod: number, width: number, height: number) {
    const across = Math.ceil(width / 4)
    const down = Math.ceil(height / 4)
    const drawn = new WebGLRenderTarget(across, down, {
      format: RGBAIntegerFormat, type: UnsignedIntType, internalFormat: 'RGBA32UI', depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter,
    })
    try {
      uniforms.src.value = target.texture
      uniforms.two.value = slopes
      uniforms.lod.value = lod
      uniforms.screen.value = target.texture.colorSpace === SRGBColorSpace
      return { data: new Uint8Array((await sheet.read(material, drawn)).buffer), width, height }
    } finally {
      drawn.dispose()
    }
  }

  return {
    prepare: () => sheet.prepare(material),
    async squeeze(target, slopes) {
      const { width, height } = target
      try {
        const sizes = []
        for (let lod = 0; ; lod++) {
          const w = Math.max(1, width >> lod)
          const h = Math.max(1, height >> lod)
          sizes.push(await blocks(target, slopes, lod, w, h))
          if (w === 1 && h === 1) break
        }
        const packed = new CompressedTexture(sizes, width, height, slopes ? RED_GREEN_RGTC2_Format : RGBA_S3TC_DXT5_Format)
        packed.minFilter = LinearMipmapLinearFilter
        packed.magFilter = LinearFilter
        packed.wrapS = target.texture.wrapS
        packed.wrapT = target.texture.wrapT
        packed.anisotropy = target.texture.anisotropy
        packed.colorSpace = target.texture.colorSpace
        packed.needsUpdate = true
        await breathe()
        gl.initTexture(packed)
        packed.mipmaps = [{ data: new Uint8Array(0), width, height }] // the card has them now, so the page need not
        return packed
      } finally {
        target.dispose()
      }
    },
    dispose: () => material.dispose(),
  }
}
