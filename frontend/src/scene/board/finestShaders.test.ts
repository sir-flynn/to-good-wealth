import { type Material, MeshPhysicalMaterial, MeshStandardMaterial, ShaderLib, Texture, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { createRoomsMaterial } from '../../models/house/rooms/roomsMaterial'
import { glassFor } from '../../models/materials/glass'
import { createSolidMaterial } from '../../models/materials/solid'
import { makeFinest } from '../../pieces/kit/finest'
import { bronzeFor } from './bronze'
import { closeUp } from './closeUp'
import { inlaid } from './inlaid'

/** The shader three.js supplies, as the material changes it. */
function changed(material: Material) {
  const { vertexShader, fragmentShader } = ShaderLib.physical
  const shader = { vertexShader, fragmentShader, uniforms: {} } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

// Each word stands for one of the changes; a new release of three.js that renames a part of its shader would lose it without a sound.
it.each<[string, Material, string[], string[]]>([
  ['paving', closeUp(new MeshStandardMaterial(), { depth: 1 }), ['vSlab = slab'], ['varying vec4 vSlab', 'closeUp.z', 'relieved(-vViewPosition', 'uniform sampler2D bumpMap', 'sunShine']],
  ['globe', closeUp(new MeshPhysicalMaterial(), { depth: 1 }), ['vSlab = slab'], ['relieved(-vViewPosition']],
  ['inlay', inlaid(new MeshStandardMaterial(), new Texture()), [], ['texture2D(veins', 'float proud', 'inlayRise.x', 'sunShine']],
  ['bronze', bronzeFor('finest'), ['vTurned = position'], ['varying vec3 vTurned', 'scratch']],
  ['model', createSolidMaterial('high', 'finest', 1).material, ['vLocal = position'], ['vec4 rising', 'vec3 lift', 'worn * .25', 'lift - out3', 'behind * thin']],
  ['rooms', createRoomsMaterial({ detail: 'high', surface: 'finest' }, true).material, ['vLocal = position', 'surface.z / 50.', 'uRooms[from]'], ['* vRoom.x', 'vLamplight.rgb * uGain', 'glinting()', 'float used', '#if 0']],
  ['glass', glassFor('finest'), ['vPane = position'], ['varying vec3 vPane', 'bend.x', 'seen * mirrored']],
  ['paint', makeFinest('#c2554f').paint, ['vPiece = position'], ['float speck', 'lean *', 'clearcoatSpecularDirect /=']],
])('still finds every place in the shader for the finest %s', (_, material, vertex, fragment) => {
  const shader = changed(material)
  for (const word of vertex) expect(shader.vertexShader).toContain(word)
  for (const word of fragment) expect(shader.fragmentShader).toContain(word)
})

it('leaves the models of the other levels as they were', () => {
  expect(changed(createSolidMaterial('high', 'fine', 1).material).fragmentShader).not.toContain('rising')
})
