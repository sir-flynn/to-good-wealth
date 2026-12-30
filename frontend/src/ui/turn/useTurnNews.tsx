import type { ReactNode } from 'react'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { CaseProgress, Verdict } from '../court/CourtNews'
import { useVerdictNews } from '../court/useVerdictNews'
import { FameNews, PaperNews } from '../fame/FameNews'
import { stageNews } from '../logic/closing'
import { openCases } from '../logic/court'
import { crazeHint } from '../logic/craze'
import { creditNews } from '../logic/credit'
import { dearNews } from '../logic/dearHindsight'
import { justKnown } from '../logic/fame'
import { coverHindsight, justEnded } from '../logic/insurance'
import { endingNews } from '../logic/investing'
import { rateNews } from '../logic/rates'
import { justLeft } from '../logic/residency'
import { HotelNews } from '../residency/HotelNews'
import { PartnerNews } from '../romance/PartnerNews'
import { useWorldNews } from '../world/useWorldNews'
import { WorldNews } from '../world/WorldNews'

export interface NewsItem { key: string; node: ReactNode }

const say = (key: string, words: string | null | false, look: string = text.quiet): NewsItem[] => (words ? [{ key, node: <p className={look}>{words}</p> }] : [])

/** What has happened since a player's last turn, most urgent first: what changes this turn, then what cost or brought them something, then how
 * older choices turned out. What needs a decision and letters from the Ministry are not among these, since they are always in view. */
export function useTurnNews(state: GameState, me: Player): NewsItem[] {
  const verdicts = useVerdictNews(state, me)
  const world = useWorldNews(state, me)
  const { fame, residency, partner } = me
  const event = world ? [{ key: 'world', node: <WorldNews state={state} me={me} world={world} /> }] : []
  const over = world?.phase === 'over' // when what comes next matters more
  return [
    ...say('famous', crazeHint(me), text.note),
    ...say('stage', stageNews(state, me), text.note),
    ...verdicts.map((suit) => ({ key: suit.id, node: <Verdict suit={suit} state={state} me={me} /> })),
    ...endingNews(state, me).flatMap((words) => say(words, words, text.note)),
    ...(fame?.news ? [{ key: 'papers', node: <PaperNews news={fame.news} /> }] : []),
    ...(over ? [] : event),
    ...(state.rates ? rateNews(state.rates, me).flatMap((words) => say(words, words, text.body)) : []),
    ...(me.ring === 'inner' ? say('credit', creditNews(me, state)) : []),
    ...(justKnown(state, me) ? [{ key: 'known', node: <FameNews state={state} me={me} /> }] : []),
    ...(partner?.status === 'married' && partner.since === state.turnNo ? [{ key: 'wedding', node: <PartnerNews state={state} me={me} /> }] : []),
    ...openCases(state, me).map((suit) => ({ key: suit.id, node: <CaseProgress suit={suit} state={state} me={me} /> })),
    ...(over ? event : []),
    ...(residency?.months.length === 0 || justLeft(state, me) ? [{ key: 'hotel', node: <HotelNews state={state} me={me} /> }] : []),
    ...say('borrowed', dearNews(state, me)),
    ...justEnded(state, me).flatMap((cover) => say(cover.id, coverHindsight(cover))),
  ]
}
