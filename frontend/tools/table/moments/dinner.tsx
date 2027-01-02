import content from '../../../../backend/internal/game/content/sky_dinner.json'
import type { DinnerNews, GameState, Mine } from '../../../src/net/protocol'
import { useEvening } from '../../../src/scene/skyDinner/evening'
import type { DinnerStage } from '../../../src/scene/skyDinner/evening'
import { AtDinner } from '../../../src/ui/dinner/AtDinner'
import { fetchWords } from '../../../src/ui/dinner/later'
import { PictureOfDinner } from '../../../src/ui/dinner/PictureOfDinner'
import type { Drawn } from '../moment'
import { goodLife } from '../people'
import { InGame } from './h'

await fetchWords() // as a game has them once somebody is asked

const id = 'dinner-41'
/** The longest of the four, for the card to hold. */
const telling = content.tellings.reduce((a, b) => (b.table.body.length + b.seats.map(({ label }) => label).join('').length > a.table.body.length + a.seats.map(({ label }) => label).join('').length ? b : a))
const invitation = { id, title: telling.title, body: telling.body, answers: content.answers }
const table = { id, ...telling.table, seats: telling.seats.map(({ kind, label }) => ({ label, ...(kind === 'pay' && { cost: 1_119_000 }) })) }
const text = telling.seats.find(({ kind }) => kind === 'pay')!.text

/** The page over the picture, with a flat evening in its place. */
function Away({ stage }: { stage: DinnerStage }) {
  useEvening.setState({ stage, id })
  return <div style={{ position: 'fixed', inset: 0, background: 'linear-gradient(#cfc7d6, #a183a6 45%, #53336d)' }}><AtDinner /></div>
}

const dinner = (name: string, news: DinnerNews, show: Drawn['show'], state: GameState = goodLife({ cash: 2_000_000 })): Drawn => ({ name: `dinner ${name}`, state, mine: { dinner: news } as Mine, show })
const poor = goodLife({ cash: 900 })

export const moments: Drawn[] = [
  dinner('invitation', { invitation }, () => <InGame />),
  dinner('card invitation', { invitation }, () => <InGame press={invitation.title} />),
  dinner('chairs', { table }, () => <InGame />),
  dinner('card chairs', { table }, () => <InGame press={table.title} />, poor),
  dinner('going up', { table }, () => <Away stage="up" />),
  dinner('at the table', { table }, () => <Away stage="table" />),
  dinner('short at the table', { table }, () => <Away stage="table" />, poor),
  dinner('came of it', { reply: { id, kind: 'dined', text, cash: -1_119_000, name: 1 } }, () => <Away stage="after" />),
  dinner('picture', { table }, () => <PictureOfDinner id={id} />),
]
