const HALF = 30

/** How long a game takes, to the nearest half hour, since nobody can say it better than that: "about 2½ hours". */
export function hoursOf(minutes: number): string {
  const halves = Math.max(1, Math.round(minutes / HALF))
  if (halves === 1) return 'about ½ hour'
  const whole = Math.floor(halves / 2)
  return `about ${whole}${halves % 2 ? '½' : ''} ${halves === 2 ? 'hour' : 'hours'}`
}
