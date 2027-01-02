/** Where haze begins and hides everything, in metres, for a camera so many metres above the place. The air thins as it climbs. */
export function hazeAt(height: number): [from: number, whole: number] {
  const reach = Math.max(1, height / 700) ** 0.8
  return [1200 * reach, 17000 * reach]
}
