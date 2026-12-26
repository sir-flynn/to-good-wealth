/** The stages of a business, in order. The server counts them from 0. */
const STAGES = ['Start-up', 'Growing', 'Listed']

export const stageName = (stage = 0) => STAGES[stage] ?? STAGES[0]
