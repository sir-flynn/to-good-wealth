import { create } from 'zustand'

/** What somebody pressed to open a sheet, where one sheet serves several: whose place card it was, and which part of the post. */
export const useAt = create<{ seat: string | null; post: 'log' | 'letters' | null }>()(() => ({ seat: null, post: null }))

/** Just before the sheet `table` is opened from one place card. Without it, the sheet has everybody. */
export const atSeat = (id: string) => useAt.setState({ seat: id })

/** Just before the sheet `letters` is opened. Without it, the sheet opens at the letters once there are any. */
export const atPost = (post: 'log' | 'letters') => useAt.setState({ post })
