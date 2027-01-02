// The gallop: where its middle runs and how high, as one formula for what is built and for the horses, which move in their shader.

/** It is drawn from a fold in the land on the left to the far side of the brow on the right. */
export const [FROM, TO] = [-200, 260]
/** Half the width of the sand, and how far from its middle the rails stand. */
export const [HALF, RAILS] = [2.25, 2.75]
/** Metres in a second, and the clock at which the pictures of those who stand still are taken. */
export const [SPEED, STILL] = [9.8, 115.654e-1]

const over = (u: number, from: number) => Math.max(0, u - from)
/** Its middle: past the lawn, and bending slowly away at both ends. */
export const gallopAt = (u: number) => 42.5 - 1.4e-3 * over(u, 20) ** 2 - 8e-4 * over(-u, 40) ** 2
/** Its height: one in twenty-five to the right, over a brow, and down into the fold on the left. */
export const climb = (u: number) => -0.75 + 0.04 * u - 2.5e-4 * over(u, 120) ** 2 - 5e-4 * over(-u, 90) ** 2
/** How far it goes aside for each metre of u. */
export const bend = (u: number) => -2.8e-3 * over(u, 20) + 1.6e-3 * over(-u, 40)
/** A spot beside its middle, positive towards whoever looks at the house. */
export const beside = (u: number, by: number): [u: number, v: number] => {
  const long = Math.hypot(1, bend(u))
  return [u - bend(u) / long * by, gallopAt(u) + by / long]
}

/** The same for shaders: where the middle is, and which way it goes. */
export const PATH = `float over(float u,float from){return max(0.,u-from);}
vec3 gallop(float u){float a=over(u,20.),b=over(-u,40.),c=over(u,120.),d=over(-u,90.);return vec3(u,-.75+.04*u-2.5e-4*c*c-5e-4*d*d,42.5-1.4e-3*a*a-8e-4*b*b);}
vec3 along(float u){return normalize(vec3(1.,.04-5e-4*over(u,120.)+.001*over(-u,90.),-2.8e-3*over(u,20.)+1.6e-3*over(-u,40.)));}`
