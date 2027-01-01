import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry, ShaderMaterial } from 'three'
import { uniforms } from '../../environment/atmosphere'
import { waterTime } from '../materials/solid'
import { halfBeam, HULL, LENGTH } from './yachtHull'

/** How far from her side the water is stirred, in metres, and how much further astern, where the tide runs off her. */
const REACH = 9
const ASTERN = 13
/** A hand's breadth over the sea, in the units of the scene. */
const AFLOAT = 0.012

const vertexShader = /* glsl */ `
attribute vec2 place;
varying vec2 vPlace;
void main() {
  vPlace = place;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

// `place` is how far along her and how far from her side, in metres. Lines of light part from her side and fade; under the platform and along
// her, lamps shine in the water once it grows dark. All of it is softer than a dot wherever it is too far off to be seen.
const fragmentShader = /* glsl */ `
uniform float uTime, lamps;
uniform vec3 horizon;
varying vec2 vPlace;
float wander(vec2 p) { return sin(p.x * .31 + sin(p.y * .9 + p.x * .11) * 1.7) * .6 + sin(p.x * .13 - p.y * .5) * .8; }
void main() {
  float away = vPlace.y, along = vPlace.x;
  float fade = 1. - smoothstep(0., 1., away / mix(${ASTERN.toFixed(1)}, ${REACH.toFixed(1)}, smoothstep(0., 30., along)));
  fade *= 1. - smoothstep(98., 106., along);
  float q = away * 1.15 - uTime * .32 + wander(vec2(along, away + uTime * .1));
  float thin = fwidth(q);
  float crest = pow(.5 + .5 * cos(q * 2.6), 6.) * (1. - smoothstep(.3, 1.1, thin)) * (.45 + .55 * sin(along * .21 + q * .4));
  float edge = (1. - smoothstep(0., .75 + thin, away)) * (.55 + .2 * sin(along * .8 + uTime * .5));
  float stirred = max(0., crest) * fade * fade * .34 + edge * .3;
  float under = exp(-away * .55) * (.62 + .38 * cos(along * .698)) * lamps * .62 * fade;
  vec3 c = mix(horizon * .8 + .06, vec3(.34, .50, 1.), under / max(1e-3, under + stirred));
  gl_FragColor = vec4(c, clamp(under + stirred, 0., .85));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** Half round her at the water, from the middle of her stern to her stem, and rows of it further and further out. */
function buildStir(): BufferGeometry {
  const k = HULL / LENGTH
  const steps = 44
  const rows = [0, 0.05, 0.14, 0.3, 0.6, 1]
  const line = [[0.1, 0], [0.15, 1.6], [0.35, 3.1], [0.8, 4.5], [1.7, 5.6], ...Array.from({ length: steps + 1 }, (_, i) => {
    const x = 3.2 + (106.6 - 3.2) * (i / steps)
    return [x, halfBeam(Math.min(LENGTH, x * LENGTH / 106.6))]
  })]
  const positions: number[] = []
  const places: number[] = []
  const indices: number[] = []
  for (const side of [-1, 1]) {
    const first = places.length / 2
    line.forEach(([x, w], i) => {
      // the way out is evened over a few points, so that the ripples run round her quarters without a corner
      const at = (n: number) => (n < 0 ? [line[-n][0], -line[-n][1]] : line[Math.min(n, line.length - 1)])
      const [a, b] = [at(i - 3), at(i + 3)]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const [nx, nw] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
      for (const row of rows) {
        const far = row * (REACH + (ASTERN - REACH) * Math.max(0, 1 - x / 30)) - 0.4
        positions.push((x + nx * far - LENGTH / 2) * k, AFLOAT, side * Math.max(0, w + nw * far) * k)
        places.push(x, Math.max(0, far))
      }
    })
    for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
      const a = first + i * rows.length + j
      const b = a + rows.length
      if (side > 0) indices.push(a, a + 1, b + 1, a, b + 1, b)
      else indices.push(a, b + 1, a + 1, a, b, b + 1)
    }
  }
  const stir = new BufferGeometry()
  stir.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  stir.setAttribute('place', new BufferAttribute(new Float32Array(places), 2))
  stir.setIndex(indices)
  return stir
}

/** The water about Aqualot where she lies: ripples that part from her side, and her lamps under it by night. */
export function AqualotWater() {
  const stir = useMemo(buildStir, [])
  const material = useMemo(() => new ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
    uniforms: { uTime: waterTime, lamps: uniforms.lamps, horizon: uniforms.horizon },
  }), [])
  useEffect(() => () => { stir.dispose(); material.dispose() }, [stir, material])
  return <mesh geometry={stir} material={material} renderOrder={1} />
}
