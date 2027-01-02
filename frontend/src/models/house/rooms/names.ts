/** Every part of the house whose lamps come on and go out by themselves, in the order that a point knows them by. The first three run into one another. */
export const ROOMS = ['living', 'dining', 'hall', 'kitchen', 'bath', 'bedroom', 'study', 'landing', 'younger', 'terrace'] as const
export type RoomName = (typeof ROOMS)[number]
