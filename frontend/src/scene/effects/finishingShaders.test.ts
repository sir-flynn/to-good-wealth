import { AgXToneMapping, PerspectiveCamera, SRGBColorSpace, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { Pass } from 'three/addons/postprocessing/Pass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { expect, it } from 'vitest'
import { CrispPass } from './CrispPass'
import { FineBloomPass } from './FineBloomPass'
import { settleOutput, shadersIn } from './finishingShaders'
import { GRADE } from './gradeShader'
import { LightPass } from './light/LightPass'
import { OcclusionPass } from './OcclusionPass'

// Bloom: one for the bright parts, five blurs, one to gather them and one to add them to the picture.
it.each<[string, Pass, number]>([
  ['occlusion', new OcclusionPass(new PerspectiveCamera(), 'soft'), 3],
  ['fine occlusion', new OcclusionPass(new PerspectiveCamera(), 'fine'), 3],
  ['light', new LightPass(new PerspectiveCamera(), new WebGLRenderTarget(1, 1)), 7],
  ['bloom', new UnrealBloomPass(new Vector2(1, 1), 1, 1, 1), 8],
  ['fine bloom', new FineBloomPass(1), 3],
  ['crisp', new CrispPass(), 2],
  ['grade', new ShaderPass(GRADE), 1],
])('finds every shader of the %s pass', (_, pass, count) => {
  expect(shadersIn(pass)).toHaveLength(count)
})

it('settles the output pass on the shader it will draw with', () => {
  const pass = new OutputPass()
  settleOutput(pass, { outputColorSpace: SRGBColorSpace, toneMapping: AgXToneMapping, toneMappingExposure: 1 } as WebGLRenderer, new WebGLRenderTarget(1, 1))
  expect(pass.material.defines).toEqual({ SRGB_TRANSFER: '', AGX_TONE_MAPPING: '' })
  expect(shadersIn(pass)).toEqual([pass.material])
})
