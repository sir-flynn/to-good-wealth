const [FIVE, TEN, HALF, HOUR, LONG] = [5, 10, 30, 60, 100]

/** How long a game takes, no better than anybody could say it: to five minutes within an hour, or a short game and a normal one against bots would read the same, then to ten, "80 minutes", and then to half an hour, "2½ hours". */
export function hoursOf(minutes: number): string {
  const step = minutes < HOUR ? FIVE : TEN
  if (minutes < LONG) return `${Math.max(1, Math.round(minutes / step)) * step} minutes`
  const halves = Math.round(minutes / HALF)
  return `${Math.floor(halves / 2)}${halves % 2 ? '½' : ''} hours`
}
