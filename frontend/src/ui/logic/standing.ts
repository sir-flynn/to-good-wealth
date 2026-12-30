import type { NameId } from '../../net/protocol'

/** What people call somebody, by their reputation. */
export const NAMES: Record<NameId, string> = { doubted: 'Doubted', known: 'Known', trusted: 'Trusted' }
