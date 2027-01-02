import { Reputation } from '../../fame/Reputation'
import type { SheetProps } from './props'

/** The plate at who counts on you. */
export const CountingSheet = (props: SheetProps) => <Reputation {...props} at="counting" />
