import { type ReactNode, useEffect, useRef } from 'react'
import dreams from '../../../../backend/internal/game/content/dreams.json'
import type { PastGame } from '../../../src/choosing/keptGames'
import type { Dream, GameState, Player } from '../../../src/net/protocol'
import { useGame, useMe } from '../../../src/net/store'
import { Alone } from '../../../src/lobby/dreams/Alone'
import { FirstPage } from '../../../src/lobby/FirstPage'
import { LobbyTable } from '../../../src/lobby/LobbyTable'
import small from '../../../src/lobby/Welcome.module.css'
import tools from '../../../src/settings/CornerTools.module.css'
import { SettingsSheet } from '../../../src/settings/SettingsSheet'
import { useWide } from '../../../src/settings/useWide'
import { Switch } from '../../../src/settings/Switch'
import settings from '../../../src/settings/Settings.module.css'
import { Icon } from '../../../src/ui/common/Icon'
import { HowToPlay } from '../../../src/ui/help/HowToPlay'
import { player, race, state } from '../../../src/ui/logic/testState'
import type { Drawn } from '../moment'
import { goodLife } from '../people'

// Before a game: the first page, the lobby for a host and for a guest, and what opens from them. B-Welcome, B-Lobby and B-LobbyPhone are not
// in drawn.mjs, as nothing in them stands by ui/table/places.ts, so they are held to by eye.

const LAPTOPS = ['1366x768', '1366x650', '1280x720', '1024x768', '960x560', '1920x1080']
const PHONES = ['390x844', '390x664', '360x740', '844x390', '667x375', '768x1024', '320x640']
const nothing = () => {}

/** Stand-ins for what asks whether there are maps, which only a whole build knows. */
function Corner({ help }: { help?: boolean }) {
  const names = useWide() ? [...(help ? ['How to play'] : []), 'Mute all sound', 'Settings'] : ['Settings, sound and help']
  return <div className={tools.tools}>{names.map((name) => <button key={name} type="button" className={tools.open} aria-label={name}><Icon name="help" size={22} weight={8} /></button>)}</div>
}
const World = () => <fieldset className={settings.group}><legend>The real world</legend><Switch label="Fetch maps of the world" note="Several megabytes, a few at a time." checked onChange={nothing} /></fieldset>

function Lobby() {
  const { state: now } = useGame()
  const mine = useMe()
  return now && mine && <LobbyTable state={now} me={mine} corner={<Corner help />} />
}

const choices = [{ length: 'short' as const, flag: 65, walks: 52, rounds: 40, minutes: 100 }, { length: 'normal' as const, flag: 80, walks: 61, rounds: 50, minutes: 120 }, { length: 'long' as const, flag: 95, walks: 70, rounds: 60, minutes: 150 }]
const me = player({ name: 'Maximilian', dreamId: 'equestrian-estate', piece: 'vintage-racer' })
const rest: Player[] = [
  player({ id: 'rafe', name: 'Rafe', colour: '#D9B36C', dreamId: 'grandvenor-house', ready: true }),
  player({ id: 'bart', name: 'Bartholomew', colour: '#9DB8AE', dreamId: 'aqualot', bot: true, ready: true }),
  player({ id: 'clem', name: 'Clementine', colour: '#B79AE0', dreamId: 'city-farm', ready: true }),
  player({ id: 'marl', name: 'Marlowe', colour: '#E58E9A', dreamId: 'stadium-box' }),
  player({ id: 'otti', name: 'Ottilie', colour: '#7FA3C7', dreamId: 'lake-cabin', bot: true, ready: true }),
]
const lobby = (players: Player[], patch: Partial<GameState> = {}) => state(players, { code: 'K7QXM', phase: 'lobby', dreams: dreams as Dream[], race: race({ flag: 80, choices }), ...patch })
const six = lobby([me, ...rest])
const guest = lobby([{ ...rest[0], id: 'host' }, { ...me, dreamId: 'city-farm' }, ...rest.slice(1)], { hostId: 'host' })
/** The longest of everything: names of 20 letters that do not break, one dream chosen by five, and words that take the most room. */
const long = lobby(
  [{ ...me, name: 'Maximilian-Alexander', dreamId: 'queensdown-house', piece: 'austere-merton' }, ...rest.map((one, i) => ({ ...one, name: `WilhelminaFeatherst${i}`, bot: false, ready: i > 1, connected: i !== 4, dreamId: 'queensdown-house' as const }))],
  { race: race({ flag: 95, length: 'long', choices: choices.map((one) => ({ ...one, minutes: one.minutes + 90 })) }) },
)

/** The first page reads how it was come by from the address, and what is going on from the store. */
function arrive(patch: Partial<ReturnType<typeof useGame.getState>> = {}, search = '', games: PastGame[] = []) {
  history.replaceState(null, '', `${location.pathname}${search}`)
  localStorage.setItem('tgw-name', 'Maximilian')
  localStorage.setItem('tgw-past-games', JSON.stringify(games))
  useGame.setState({ status: 'idle', state: null, error: null, bed: null, ...patch })
  return <FirstPage corner={<Corner />} credits={<button type="button" className={small.link}>Maps © OpenStreetMap, EOX and others</button>} />
}

/** Presses its way to something that only a press opens. */
function Pressed({ names, children }: { names: string[]; children: ReactNode }) {
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    for (const name of names) [...document.querySelectorAll<HTMLElement>('button')].findLast((one) => (one.ariaLabel ?? one.textContent ?? '').startsWith(name))?.click()
  }, [names])
  return children
}
const pressed = (...names: string[]) => () => <Pressed names={names}><Lobby /></Pressed>

export const moments: Drawn[] = [
  { name: 'f first page', state: six, show: () => arrive() },
  { name: 'f invitation', state: six, show: () => arrive({}, '?room=K7QXM') },
  { name: 'f first page with trouble', state: six, show: () => arrive({ error: 'There is no game with that code, or everybody has left it. Ask for the link again, or start one of your own.' }, '?room=K7QXM') },
  { name: 'f first page of somebody who has played', state: six, show: () => arrive({}, '', [{ id: 'one', date: '2026-12-30', length: 'short', place: 1, judged: 12, score: 71, kinds: [] }]) },
  { name: 'f connecting', state: six, show: () => arrive({ status: 'connecting' }) },
  { name: 'f good night', state: six, show: () => arrive({ bed: 'K7QXM' }) },
  { name: 'f lobby', state: six, show: () => <Lobby /> },
  { name: 'f lobby of a guest', state: guest, show: () => <Lobby /> },
  { name: 'f lobby with the longest words', state: long, show: () => <Lobby /> },
  { name: 'f lobby alone', state: lobby([me]), show: () => <Lobby /> },
  { name: 'f lobby with one bot', state: lobby([me, rest[1]]), show: () => <Lobby /> },
  { name: 'f lobby of a guest who waits', state: { ...long, hostId: 'rafe', players: long.players.map((one) => (one.id === 'me' ? { ...one, ready: true } : one)) }, show: () => <Lobby /> },
  { name: 'f your choices', state: long, at: PHONES, show: pressed('Your choices') },
  { name: 'f the table of a guest', state: guest, at: PHONES, show: pressed('The table') },
  { name: 'f a place card', pressed: true, state: long, at: LAPTOPS, show: pressed('WilhelminaFeatherst1', 'Remove') },
  { name: 'f your own place card', state: six, at: LAPTOPS, show: pressed('Maximilian') },
  { name: 'f removing somebody', state: long, at: PHONES, show: pressed('Remove WilhelminaFeatherst1') },
  { name: 'f all dreams', state: guest, show: pressed('See them all') },
  { name: 'f a dream by itself', state: six, show: () => <Alone dream={(dreams as Dream[]).find(({ id }) => id === 'namesake-park')} /> },
  { name: 'f settings', state: six, show: () => <SettingsSheet inLobby onClose={nothing}><World /></SettingsSheet> },
  { name: 'f settings in a game', state: goodLife(), show: () => <SettingsSheet inGame onClose={nothing}><World /></SettingsSheet> },
  { name: 'f how to play', state: six, show: () => <HowToPlay onClose={nothing} /> },
]
