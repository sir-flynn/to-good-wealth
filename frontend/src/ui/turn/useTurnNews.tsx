import type { ReactNode } from 'react'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { CaseProgress, Verdict } from '../court/CourtNews'
import { useVerdictNews } from '../court/useVerdictNews'
import { DreamLifeNews } from '../dream/DreamLifeNews'
import { FameNews, PaperNews } from '../fame/FameNews'
import { stageNews } from '../logic/closing'
import { openCases } from '../logic/court'
import { crazeHint } from '../logic/craze'
import { creditNews } from '../logic/credit'
import { dearNews } from '../logic/dearHindsight'
import { justKnown } from '../logic/fame'
import { coverHindsight, justEnded } from '../logic/insurance'
import { endingNews } from '../logic/investing'
import { dealNews, owes, rateNews } from '../logic/rates'
import { openedByOthers, openedWords } from '../logic/landmarkNews'
import { takenFrom, takenWords } from '../logic/quarters'
import { justLeft } from '../logic/residency'
import { HotelNews } from '../residency/HotelNews'
import { PartnerNews } from '../romance/PartnerNews'
import { RowNews } from '../rows/RowNews'
import { useRowNews } from '../rows/useRowNews'
import { useWorldNews } from '../world/useWorldNews'
import { WorldNews } from '../world/WorldNews'
import { useOnceEach } from './useOncePerGame'

export interface NewsItem { key: string; node: ReactNode; /** Told on this turn and no other, so it is never folded away. */ once?: boolean }

const say = (key: string, words: string | null | false | undefined, look: string = text.quiet): NewsItem[] => (words ? [{ key, node: <p className={look}>{words}</p> }] : [])

/** What has happened since a player's last turn: what is told only once, then what changes this turn, then what cost or brought them something,
 * then what stays as it was, and last how older choices turned out. What needs a decision and letters from the Ministry are not among these, since they are always in view. */
export function useTurnNews(state: GameState, me: Player): NewsItem[] {
  const verdicts = useVerdictNews(state, me)
  const world = useWorldNews(state, me)
  const row = useRowNews(state, me)
  const fresh = useOnceEach('tgw-empire', [...takenFrom(state, me.id), ...openedByOthers(state, me.id)].map(({ seq }) => `${seq}`), state)
  const { fame, residency, partner } = me
  const event = world ? [{ key: 'world', once: world.phase !== 'over', node: <WorldNews state={state} me={me} world={world} /> }] : []
  const over = world?.phase === 'over' // when what comes next matters more
  const rate = say('rate', state.rates && rateNews(state.rates, me), text.body)
  const follows = owes(me) && !me.fixed // the bank's rate, so that a new one changes what they pay
  return [
    ...verdicts.map((suit) => ({ key: suit.id, once: true, node: <Verdict suit={suit} state={state} me={me} /> })),
    ...(over ? [] : event),
    ...say('quarters', takenFrom(state, me.id).filter(({ seq }) => fresh.includes(`${seq}`)).map((taken) => takenWords(state, taken, me)).join(' '), text.note).map((item) => ({ ...item, once: true })),
    ...openedByOthers(state, me.id).filter(({ seq }) => fresh.includes(`${seq}`)).flatMap((done) => say(`landmark-${done.ref}`, openedWords(state, done), text.body)),
    ...(row ? [{ key: 'row', once: true, node: <RowNews state={state} me={me} row={row} /> }] : []),
    ...(me.dreamLife?.news ? [{ key: 'dream', once: true, node: <DreamLifeNews me={me} /> }] : []),
    ...say('hobby', me.hobbyNews, text.body).map((item) => ({ ...item, once: true })),
    ...say('famous', crazeHint(me), text.note),
    ...say('stage', stageNews(state, me), text.note).map((item) => ({ ...item, once: true })),
    ...(follows ? rate : []),
    ...endingNews(state, me).flatMap((words) => say(words, words, text.note)),
    ...(fame?.news ? [{ key: 'papers', node: <PaperNews news={fame.news} /> }] : []),
    ...(me.ring === 'inner' ? say('credit', creditNews(me, state)) : []),
    ...(justKnown(state, me) ? [{ key: 'known', node: <FameNews state={state} me={me} /> }] : []),
    ...(partner?.status === 'married' && partner.since === state.turnNo ? [{ key: 'wedding', node: <PartnerNews state={state} me={me} /> }] : []),
    ...openCases(state, me).map((suit) => ({ key: suit.id, node: <CaseProgress suit={suit} state={state} me={me} /> })),
    ...(over ? event : []),
    ...(follows ? [] : rate),
    ...(residency?.months.length === 0 || justLeft(state, me) ? [{ key: 'hotel', node: <HotelNews state={state} me={me} /> }] : []),
    ...say('borrowed', dearNews(state, me)),
    ...justEnded(state, me).flatMap((cover) => say(cover.id, coverHindsight(cover))),
    ...say('deal', state.rates && dealNews(state.rates, me)),
  ]
}
