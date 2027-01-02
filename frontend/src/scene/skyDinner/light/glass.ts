import { DoubleSide, ShaderMaterial } from 'three'
import type { DinnerLevel } from '../levels'
import { AIR } from './air.glsl'
import { LAMPLIGHT } from './solid'

/**
 * Clear glass: it covers what is behind it by as much as it mirrors, a little head on and nearly all along its surface. `SHEEN` is a plain film, `SKY`
 * has the sky and the sun in it, and `TABLE` the lamps too. `edge` runs from 0 in the middle of a pane to 1 at its rim, where the glass is green.
 */
export const glassMaterial = (glass: DinnerLevel['glass']) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, premultipliedAlpha: true,
  defines: { ...(glass > 0 && { SHEEN: 1 }), ...(glass > 1 && { SKY: 1 }), ...(glass > 2 && { TABLE: 1 }) },
  vertexShader: 'attribute float edge; varying vec3 vAt, vFace; varying float vEdge; void main() { vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; vFace = normal; vEdge = edge; gl_Position = projectionMatrix * viewMatrix * at; }',
  fragmentShader: /* glsl */ `varying vec3 vAt, vFace; varying float vEdge;
    ${AIR}
    ${LAMPLIGHT}
    void main() {
      vec3 look = normalize(vAt - cameraPosition), n = normalize(vFace);
      if (dot(n, look) > 0.) n = -n;
      float rim = smoothstep(.86, 1., vEdge), thin = vEdge < 0. ? 1. : 0.; // a drinking glass is all rim
      #ifdef SKY
      n = normalize(n + vec3(noise(vAt.xy * 1.7 + vAt.z) - .5, noise(vAt.yz * 1.5 + 9.) - .5, noise(vAt.zx * 1.6 + 5.) - .5) * .012);
      #endif
      float facing = abs(dot(n, look)), skin = .085 + .915 * pow(1. - facing, 3.6); // a little more than glass does, or nobody would know that it is there
      vec3 off = reflect(look, n);
      vec3 seen = airAt(off);
      #ifdef SHEEN
      seen = mirrored(off, .02);
      #endif
      #ifdef SKY
      float s = max(0., dot(off, SUN));
      seen += vec3(5., 3.4, 2.) * pow(s, 900.) + vec3(1., .7, .4) * .5 * pow(s, 50.);
      #endif
      #ifdef TABLE
      for (int i = 0; i < 10; i++) { vec3 to = vec3(LAMPS[i].x, .97, LAMPS[i].y) - vAt; float along = dot(to, off); vec3 miss = to - off * along; seen += step(0., along) * vec3(4.2, 2.1, .8) * exp(-dot(miss, miss) * 240.); }
      #endif
      float cover = skin;
      vec3 c = seen * skin;
      if (thin > .5) { float wall = pow(1. - facing, 2.); cover = .05 + .5 * wall; c = seen * (.10 + .75 * wall) + lampLight(vAt, n) * .10; }
      else {
        float streak = smoothstep(.45, .5, fract((vAt.x + vAt.y * 1.1 + vAt.z) * .21)) * smoothstep(.72, .62, fract((vAt.x + vAt.y * 1.1 + vAt.z) * .21)) * (1. - abs(n.y));
        float film = .04 + .62 * rim + .05 * streak; // the colour of its thickness, and the sky lying across it
        vec3 tint = mix(vec3(.62, .58, .66), vec3(.46, .74, .64), rim) * (allRound(n) * 1.5 + lampLight(vAt, n));
        c += tint * film * (1. - skin);
        cover += film * (1. - skin);
      }
      gl_FragColor = vec4(c / max(cover, 1e-3), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * cover, cover);
    }`,
})
