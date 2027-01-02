import type { DinnerNews, Player } from '../../net/protocol'
import type { ActionSender } from '../turn/useAction'
import { InvitationSlip } from './InvitationSlip'
import { TableSlip } from './TableSlip'

/** What lies by the dice of an evening in the sky: the invitation, or the three chairs once it is accepted. */
export function DinnerSlips({ dinner: { invitation, table }, me, act, busy }: ActionSender & { dinner: DinnerNews; me: Player }) {
  return (
    <>
      {invitation && <ul aria-label="An invitation that only you can see"><InvitationSlip invitation={invitation} act={act} busy={busy} /></ul>}
      {table && <ul aria-label="Your table in the sky"><TableSlip table={table} me={me} act={act} busy={busy} /></ul>}
    </>
  )
}
