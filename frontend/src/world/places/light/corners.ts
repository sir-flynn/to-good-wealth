import { targetBytes } from '../../maps/memory'
import { type Camera, type BufferGeometry, Color, DataTexture, DepthTexture, InstancedMesh, type Material, Mesh, MeshBasicMaterial, NearestFilter, type Object3D, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, type Texture, Vector2, Vector4, type WebGLRenderer, WebGLRenderTarget } from 'three'

/** The finishes of the kit that do not darken corners: leaves are too loose, and the rest is seen through. A place marks its own with `loose`. */
export const LOOSE: ReadonlySet<string> = new Set(['leaves', 'water', 'pond', 'lagoon', 'jet', 'foam', 'railing', 'curtain', 'window', 'glassroof', 'lampGlass', 'lampGlow', 'lampLight', 'pool'])
/** Units a corner reaches: 1.7 metres. */
const REACH = 0.17
const HALF = 2

const across = 'varying vec2 vQ;void main(){vQ=uv;gl_Position=vec4(position.xy,0.,1.);}'
/** How much of the sky each dot of the picture loses to what stands close to it, from the depths alone. */
const FIND = `varying vec2 vQ;uniform sampler2D uDepth;uniform vec2 uDot;uniform vec4 uLens;uniform vec2 uRange,uUsed;
  float far(vec2 q){float d=textureLod(uDepth,q*uUsed,0.).r*2.-1.;return 2.*uRange.x*uRange.y/(uRange.y+uRange.x-d*(uRange.y-uRange.x));}
  vec3 at(vec2 q){float d=far(q);return vec3((q*2.-1.)*uLens.xy*d,-d);}
  void main(){vec3 p=at(vQ);if(-p.z>120.){gl_FragColor=vec4(1.);return;}
    vec3 r=at(vQ+vec2(uDot.x,0.))-p,l=p-at(vQ-vec2(uDot.x,0.)),u=at(vQ+vec2(0.,uDot.y))-p,d=p-at(vQ-vec2(0.,uDot.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
    float reach=max(${REACH},-p.z*uLens.y*uDot.y*10.);vec2 wide=reach/(-p.z*uLens.xy*2.);vec2 c=mod(gl_FragCoord.xy,4.);float turn=(c.x+c.y*4.)*.3927+c.x*1.7;float sum=0.;
    for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float a=turn+float(i)*2.39996;vec3 v=at(vQ+vec2(cos(a),sin(a))*wide*sqrt(f))-p;float m=length(v)+1e-5;
      sum+=max(0.,dot(v/m,n)-.12)*smoothstep(reach*1.6,reach*.4,m);}
    gl_FragColor=vec4(vec3(clamp(1.-sum/12.*2.1,.25,1.)),1.);}`
/** Evens out the pattern of the first, four dots by four. */
const EVEN = 'varying vec2 vQ;uniform sampler2D uFound;uniform vec2 uDot,uUsed;void main(){float s=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=textureLod(uFound,(vQ+(vec2(float(i),float(j))-1.5)*uDot)*uUsed,0.).r;gl_FragColor=vec4(vec3(s/16.),1.);}'

/** The soft dark in corners and where walls meet the ground, found from the depth of the picture at half its size just before it is drawn. */
export function createCorners() {
  const white = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  white.needsUpdate = true
  const shade = { value: white as Texture }
  const size = { value: new Vector2(1, 1) }
  const [used, dot] = [new Vector2(1, 1), new Vector2(1, 1)]
  const plain = new MeshBasicMaterial({ colorWrite: false })
  const depths = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1), minFilter: NearestFilter, magFilter: NearestFilter })
  const [found, even] = [0, 1].map(() => new WebGLRenderTarget(1, 1, { depthBuffer: false }))
  const lens = { value: new Vector4() }
  const range = { value: new Vector2() }
  const shared = { vertexShader: across, depthTest: false, depthWrite: false, toneMapped: false }
  const finding = new ShaderMaterial({ ...shared, fragmentShader: FIND, uniforms: { uDepth: { value: depths.depthTexture }, uDot: { value: dot }, uLens: lens, uRange: range, uUsed: { value: used } } })
  const evening = new ShaderMaterial({ ...shared, fragmentShader: EVEN, uniforms: { uFound: { value: found.texture }, uDot: { value: dot }, uUsed: { value: used } } })
  const sheet = new Mesh<PlaneGeometry, ShaderMaterial>(new PlaneGeometry(2, 2), finding)
  sheet.frustumCulled = false
  const room = new Scene().add(sheet)
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const view = new Vector4()

  return {
    shade, size,
    /** On the graphics card, for pictures as large as the largest so far. */
    get bytes() { return [depths, found, even].reduce((sum, target) => sum + targetBytes(target), 0) },
    /** No shade at all, for whatever is drawn before it has been found for that camera, or without it. */
    clear() { shade.value = white },
    /** Has its shaders made without holding the page up. `fog` is that of the scene, as a shader knows whether there is any. */
    async ready(gl: WebGLRenderer, { fog }: Pick<Scene, 'fog'>) {
      const before = gl.getRenderTarget()
      const waits: Promise<unknown>[] = []
      const make = (target: WebGLRenderTarget, thing: Mesh, within = new Scene()) => {
        within.add(thing)
        gl.setRenderTarget(target) // a shader is made for what it draws to
        waits.push(gl.compileAsync(within, flat))
      }
      try {
        for (const [target, material] of [[found, finding], [even, evening]] as const) make(target, new Mesh<BufferGeometry, ShaderMaterial>(sheet.geometry, material))
        // what is set down many times needs one of its own, and another if each has its own colour
        const [many, coloured] = [0, 1].map(() => new InstancedMesh(sheet.geometry, plain, 1))
        coloured.setColorAt(0, new Color())
        for (const thing of [new Mesh(sheet.geometry, plain), many, coloured]) make(depths, thing, Object.assign(new Scene(), { fog }))
      } finally {
        gl.setRenderTarget(before)
      }
      await Promise.all(waits)
    },
    /** Before the picture, for the same camera and into nothing the page sees. */
    find(gl: WebGLRenderer, scene: Scene, meshes: readonly Mesh[], camera: Camera, others: readonly Object3D[]) {
      if (!(camera instanceof PerspectiveCamera)) return void (shade.value = white)
      gl.getCurrentViewport(view)
      const [w, h] = [Math.max(1, Math.ceil(view.z / HALF)), Math.max(1, Math.ceil(view.w / HALF))]
      if (w > depths.width || h > depths.height) for (const target of [depths, found, even]) target.setSize(Math.max(w, depths.width), Math.max(h, depths.height))
      for (const target of [depths, found, even]) target.viewport.set(0, 0, w, h)
      used.set(w / depths.width, h / depths.height)
      dot.set(1 / w, 1 / h)
      size.value.set(depths.width * HALF, depths.height * HALF)
      const [x, y] = [camera.projectionMatrixInverse.elements[0], camera.projectionMatrixInverse.elements[5]]
      lens.value.set(x, y, 0, 0)
      range.value.set(camera.near, camera.far)
      const hidden = [...others, ...meshes.filter(({ userData, material }) => LOOSE.has(userData.finish as string) || userData.loose || (material as Material).transparent || (material as Material).userData.loose)].filter(({ visible }) => visible)
      const before = gl.getRenderTarget()
      const { overrideMaterial } = scene
      for (const thing of hidden) thing.visible = false
      try {
        scene.overrideMaterial = plain
        gl.setRenderTarget(depths)
        gl.render(scene, camera)
        scene.overrideMaterial = overrideMaterial
        for (const [target, material] of [[found, finding], [even, evening]] as const) {
          sheet.material = material
          gl.setRenderTarget(target)
          gl.render(room, flat)
        }
      } finally {
        scene.overrideMaterial = overrideMaterial
        for (const thing of hidden) thing.visible = true
        gl.setRenderTarget(before)
      }
      shade.value = even.texture
    },
    dispose() {
      depths.depthTexture?.dispose()
      for (const thing of [white, plain, depths, found, even, finding, evening, sheet.geometry]) thing.dispose()
    },
  }
}
export type Corners = ReturnType<typeof createCorners>
