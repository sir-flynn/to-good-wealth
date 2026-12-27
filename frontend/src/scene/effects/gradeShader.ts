import type { Preset } from '../../settings/quality'

/** The last touch: a little more contrast, and grain too fine to see that stops the evening sky from banding. */
export const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      #ifdef CINEMATIC
      c = mix(c, c * c * (3. - 2. * c), .82);
      float light = dot(c, vec3(.25, .62, .13)), most = max(c.r, max(c.g, c.b)), dull = 1. - (most - min(c.r, min(c.g, c.b)));
      // the dullest colours gain the most, so lamps and skies sing without turning garish
      c = mix(vec3(light), c, 1.02 + .15 * dull);
      // shade leans to violet and light to apricot
      c += vec3(.002, -.010, .028) * (1. - smoothstep(.0, .38, light)) * smoothstep(.0, .10, light);
      c *= mix(vec3(1.), vec3(1.035, 1.0, .945), smoothstep(.45, .95, light));
      vec2 off = vUv - .5;
      c *= 1. - .12 * smoothstep(.2, .9, dot(off, off) * 2.);
      #else
      c = mix(c, c * c * (3. - 2. * c), .55);
      #endif
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .007;
      gl_FragColor = vec4(c, 1.);
    }`,
}

/** The finest level has colour to spare, so its grade goes further. */
export const gradeFor = (lighting: Preset['lighting']) => (lighting === 'cinematic' ? { ...GRADE, defines: { CINEMATIC: 1 } } : GRADE)
