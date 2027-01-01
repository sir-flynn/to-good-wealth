/** What moves a sheet or a turned card, once that part has been fetched. Until then, and if it never comes, everything is simply there. */
export const motion: {
  /** Called when a sheet has come, and returns what to call just before it goes. */
  opens?: (sheet: HTMLElement) => () => void
  /** Called when the lower half of a card has been turned. */
  turns?: () => void
} = {}
