import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, type WebGLRenderer } from 'three'

/** A plum veil over whatever is on the canvas, a little lighter towards the middle. */
export class Veil {
  readonly scene = new Scene()
  readonly camera = new OrthographicCamera()
  private readonly cloth = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { much: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float much; void main() { gl_FragColor = vec4(mix(vec3(.20, .11, .20), vec3(.11, .06, .125), length(vUv - .5) * 1.4), much); }',
  }))

  constructor() {
    this.cloth.frustumCulled = false
    this.scene.add(this.cloth)
  }

  lay(gl: WebGLRenderer, much: number) {
    const { autoClear } = gl
    this.cloth.material.uniforms.much.value = much
    gl.autoClear = false
    gl.setRenderTarget(null)
    gl.render(this.scene, this.camera)
    gl.autoClear = autoClear
  }

  dispose() {
    this.cloth.geometry.dispose()
    this.cloth.material.dispose()
  }
}
