import { BackSide, FrontSide, ShaderMaterial } from 'three'
import { SKY_BOOST, uniforms } from './atmosphere'
import { waterUniforms } from './rainwater/waterUniforms'
import { shoreFragment, shoreVertex } from './shaders/shore'

/** The land itself, or its reflection for the levels of quality whose water mirrors only the sky. */
export const createShoreMaterial = (mirrored: boolean) =>
  new ShaderMaterial({
    defines: mirrored ? { MIRRORED: 1 } : {},
    uniforms: { ...uniforms, boost: { value: SKY_BOOST }, uRainwater: waterUniforms.uRainwater },
    vertexShader: shoreVertex,
    fragmentShader: shoreFragment,
    side: mirrored ? BackSide : FrontSide,
    transparent: mirrored,
    depthWrite: !mirrored,
  })
