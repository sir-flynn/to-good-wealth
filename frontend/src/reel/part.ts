import { partOf } from '../part'

/** The introduction, which is fetched when somebody is about to ask for it. */
export const Reel = partOf(() => import('./Reel'), 'Reel')
