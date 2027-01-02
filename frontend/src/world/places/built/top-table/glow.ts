import { MeshStandardMaterial } from 'three'
import { finish } from '../../kit/finishes/patch'

/** Clear glass with a lamp behind it: pale by day, and warm once the lamps are lit. */
export const fanlight = (uLit: { value: number }) => finish('fanlight', new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), {
  uniforms: { uLit },
  fragment: {
    '#include <common>': '#include <common>\nuniform float uLit;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.62,.28)*uLit*.95;',
  },
})
