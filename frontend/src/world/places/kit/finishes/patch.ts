import type { IUniform, Material, WebGLProgramParametersWithUniforms } from 'three'

export type Shared = Record<string, IUniform>
interface Change { vertex?: Record<string, string>; fragment?: Record<string, string>; uniforms?: Shared }

/** Puts text in place of text. A new release of three.js that words its shaders otherwise would else lose a finish without a sound. */
export function patch(source: string, changes: Record<string, string>): string {
  return Object.entries(changes).reduce((text, [find, put]) => {
    if (!text.includes(find)) throw new Error(`three.js no longer has "${find}" in its shader`)
    return text.replace(find, () => put)
  }, source)
}

/** Adds to the shader three.js writes for a material. The name keeps two finishes from sharing one shader. */
export function finish<T extends Material>(name: string, material: T, { vertex = {}, fragment = {}, uniforms = {} }: Change): T {
  material.name = name
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = patch(shader.vertexShader, vertex)
    shader.fragmentShader = patch(shader.fragmentShader, fragment)
  }
  material.customProgramCacheKey = () => `place ${name}`
  return material
}

/** Marks a finish that is seen through or blows about, though three.js takes it for solid: it darkens no corner. What is `transparent` needs no mark. */
export function loose<T extends Material>(material: T): T {
  material.userData.loose = true
  return material
}

/** Marks a finish of the ground or the water, which lies under all the rest: it is drawn last, so that nothing is worked out where something stands on it. */
export function under<T extends Material>(material: T): T {
  material.userData.under = true
  return material
}

/** Passes each point on to the fragments as it was before it was set in place. */
export const POINTS = { '#include <common>': '#include <common>\nvarying vec3 vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;' }

/** GLSL: a chance number for a point, and smooth noise. */
export const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`
