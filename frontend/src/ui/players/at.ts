import { create } from 'zustand'

/** Whose place card somebody pressed to open the sheet of everybody. */
export const useAt = create<{ seat: string | null }>()(() => ({ seat: null }))

/** Just before the sheet `table` is opened from one place card. Without it, the sheet has everybody. */
export const atSeat = (id: string) => useAt.setState({ seat: id })

