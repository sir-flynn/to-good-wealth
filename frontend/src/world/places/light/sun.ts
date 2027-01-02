const RAD = Math.PI / 180

/**
 * Where the sun stands when it is `up` degrees high on a day of the year, 1 to 366: east, up and south, as the lights of a place have it. In the
 * evening unless `morning`. Where it never comes so low or so high that day, it stands due south or north at its nearest.
 */
export function sunAt(lat: number, day: number, up: number, morning = false): [east: number, up: number, south: number] {
  const lean = -23.44 * RAD * Math.cos(2 * Math.PI * (day + 10) / 365.24)
  const [p, h] = [lat * RAD, up * RAD]
  const north = Math.min(1, Math.max(-1, (Math.sin(lean) - Math.sin(p) * Math.sin(h)) / Math.max(1e-4, Math.cos(p) * Math.cos(h))))
  const east = Math.sqrt(1 - north * north) * (morning ? 1 : -1)
  return [east * Math.cos(h), Math.sin(h), -north * Math.cos(h)]
}
