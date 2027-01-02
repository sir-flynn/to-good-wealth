/** What can be typed in a box for an amount, kept as it was typed so that the cursor stays where it is. */
export const typed = (text: string) => text.replace(/[^\d,]/g, '')

/** The amount that stands for: on the grid, and between the smallest and the most. An empty box is the smallest. */
export const settle = (wanted: number | string, unit: number, max: number): number => {
  const amount = typeof wanted === 'number' ? wanted : Number(wanted.replace(/\D/g, ''))
  return Math.min(max, Math.max(unit, Math.floor(amount / unit) * unit))
}

/** What the box shows: the player's own typing for as long as it still stands for the amount, which something else may have changed. */
export const boxText = (draft: string | null, value: number, unit: number, max: number): string =>
  draft !== null && settle(draft, unit, max) === value ? draft : value.toLocaleString('en-GB')
