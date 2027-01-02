import type { DinnerTable } from '../../net/protocol'

/** Who sits where, in the words of the evening. */
export const Chairs = ({ table }: { table: DinnerTable }) => <p>{table.body}</p>
