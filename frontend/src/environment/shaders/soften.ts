export const SOFTEN_SAMPLES = 32

export const softenVertex = /* glsl */ `
varying vec3 direction;
void main() {
  direction = position;
  gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
}`

/** Blurs the captured sky the way a surface of one roughness would see it (importance-sampled GGX, viewed head on). */
export const softenFragment = /* glsl */ `
uniform samplerCube sky;
uniform float roughness, skySize;
varying vec3 direction;

float radicalInverse(uint b) {
  b = (b << 16u) | (b >> 16u);
  b = ((b & 0x55555555u) << 1u) | ((b & 0xAAAAAAAAu) >> 1u);
  b = ((b & 0x33333333u) << 2u) | ((b & 0xCCCCCCCCu) >> 2u);
  b = ((b & 0x0F0F0F0Fu) << 4u) | ((b & 0xF0F0F0F0u) >> 4u);
  b = ((b & 0x00FF00FFu) << 8u) | ((b & 0xFF00FF00u) >> 8u);
  return float(b) * 2.3283064365386963e-10;
}

void main() {
  vec3 n = normalize(direction);
  vec3 side = normalize(cross(abs(n.z) < .999 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), n)), up = cross(n, side);
  float a2 = pow(roughness, 4.);
  float bias = log2(skySize) + .5 * log2(6. / (float(SAMPLES) * a2)) + 1.;
  vec3 sum = vec3(0.);
  float total = 0.;
  for (uint i = 0u; i < uint(SAMPLES); i++) {
    float x = (float(i) + .5) / float(SAMPLES), turn = 6.2831853 * radicalInverse(i);
    float inverse = 1. / (1. - x + a2 * x), facing = (1. - x - a2 * x) * inverse;
    if (facing <= 0.) continue;
    float spread = 2. * sqrt(a2 * x * (1. - x)) * inverse;
    vec3 from = n * facing + (side * cos(turn) + up * sin(turn)) * spread;
    sum += textureLod(sky, from, max(log2(a2 * inverse) + bias, 0.)).rgb * facing;
    total += facing;
  }
  gl_FragColor = vec4(sum / total, 1.);
}`
