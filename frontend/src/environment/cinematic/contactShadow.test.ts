import { ShaderChunk } from 'three'
import { expect, it } from 'vitest'
import './contactShadow'

const plain = (text: string) => text.replace(/\s+/g, ' ')

// Our lookup takes the place of three's by name. A new release that renames or reorders anything here would break it, or lose it without a sound.
it('stands in for the lookup that three.js still makes', () => {
  const chunk = plain(ShaderChunk.shadowmap_pars_fragment)
  const taken = 'sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord )'
  expect(chunk).toContain(`float getShadow( ${taken}`)
  expect(chunk).toContain('defined( SHADOWMAP_TYPE_BASIC )')
  expect(chunk).toContain('#define getShadow(map, size, strength, bias, radius, coord)')
  const calls = plain(ShaderChunk.lights_fragment_begin)
  for (const known of ['vec3 geometryNormal = normal', 'DirectionalLightInfo( directionalLight, directLight )', 'SpotLightInfo( spotLight, geometryPosition, directLight )']) expect(calls).toContain(known)
  for (const [light, map, coord] of [['directional', 'directionalShadowMap', 'vDirectionalShadowCoord'], ['spot', 'spotShadowMap', 'vSpotLightCoord']])
    expect(calls).toContain(
      `getShadow( ${map}[ i ], ${light}LightShadow.shadowMapSize, ${light}LightShadow.shadowIntensity, ${light}LightShadow.shadowBias, ${light}LightShadow.shadowRadius, ${coord}[ i ] )`)
})
