const [TEN, HALF, LONG] = [10, 30, 100]

/** How long a game takes, no better than anybody could say it: to ten minutes for a short one, "80 minutes", and then to half an hour, "2½ hours". */
export function hoursOf(minutes: number): string {
  if (minutes < LONG) return `${Math.max(1, Math.round(minutes / TEN)) * TEN} minutes`
  const halves = Math.round(minutes / HALF)
  return `${Math.floor(halves / 2)}${halves % 2 ? '½' : ''} hours`
}
