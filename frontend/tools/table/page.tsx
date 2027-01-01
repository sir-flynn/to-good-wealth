// The page that npm run table builds and looks at: one moment at a time, with a made-up state, and no server, board or graphics card.
import '@fontsource-variable/albert-sans'
import '@fontsource/krona-one'
import '../../src/ui/tokens.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useGame } from '../../src/net/store'
import { useBoard } from '../../src/scene/store'
import { useGuide } from '../../src/scene/town/guide'
import { Cards } from '../../src/ui/table/stages/dealt'
import type { Drawn } from './moment'

await Cards.fetch() // which a game does as it opens
const moments = Object.entries(import.meta.glob<Drawn[]>('./moments/*.tsx', { import: 'moments', eager: true })).flatMap(([file, list]) => list.map((moment) => ({ ...moment, file })))

type Told = Pick<Drawn, 'name' | 'at' | 'pressed' | 'drawing' | 'apart'>
declare global { interface Window { moments: Told[]; show: (name: string) => void } }

const root = createRoot(document.getElementById('root')!)
let shown = 0
window.moments = moments.map(({ name, at, pressed, drawing, apart }) => ({ name, at, pressed, drawing, apart }))
window.show = (name) => {
  const moment = moments.find((each) => each.name === name)
  if (!moment) throw new Error(`No moment is called ${name}`)
  useGame.setState({ state: moment.state, mine: moment.mine ?? null, myId: 'me', status: 'open', error: null, send: () => {} })
  useBoard.setState({ wide: false, looking: false }) // whatever the last one looked at
  useGuide.setState({ open: false, at: null, asked: false })
  root.render(<StrictMode key={shown++}>{moment.show()}</StrictMode>)
}
