import { PerspectiveCamera, Vector2, WebGLRenderTarget } from 'three'
import type { Pass } from 'three/addons/postprocessing/Pass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { expect, it } from 'vitest'
import { shadersIn } from './finishingShaders'
import { GRADE } from './gradeShader'
import { LightPass } from './light/LightPass'
import { OcclusionPass } from './OcclusionPass'

// Bloom: one for the bright parts, five blurs, one to gather them and one to add them to the picture.
it.each<[string, Pass, number]>([
  ['occlusion', new OcclusionPass(new PerspectiveCamera()), 3],
  ['light', new LightPass(new PerspectiveCamera(), new WebGLRenderTarget(1, 1)), 7],
  ['bloom', new UnrealBloomPass(new Vector2(1, 1), 1, 1, 1), 8],
  ['grade', new ShaderPass(GRADE), 1],
])('finds every shader of the %s pass', (_, pass, count) => {
  expect(shadersIn(pass)).toHaveLength(count)
})
