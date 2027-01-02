import { useRef } from 'react'
import type { DinnerReply, DinnerTable } from '../../net/protocol'
import { useGame } from '../../net/store'

interface Seated { table: DinnerTable | null; reply: DinnerReply | null }

/** The chairs of this evening, and then what came of it, which stays to be read although the server forgets it as their next turn begins. */
export function useSeated(id: string | null): Seated & { title: string } {
  const news = useGame(({ mine }) => mine?.dinner)
  const kept = useRef<Seated & { title: string }>({ table: null, reply: null, title: 'Dinner in the sky' })
  if (news?.table && news.table.id === id) kept.current = { table: news.table, reply: null, title: news.table.title }
  else if (news?.reply?.id === id && news?.reply) kept.current = { ...kept.current, table: null, reply: news.reply }
  else if (kept.current.table) kept.current = { ...kept.current, table: null }
  return kept.current
}
