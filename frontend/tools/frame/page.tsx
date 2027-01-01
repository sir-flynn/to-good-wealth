// The page that npm run frame builds and looks at: the whole game as it is drawn over the board, one made-up state at a time.
import '@fontsource-variable/albert-sans'
import '@fontsource/krona-one'
import '../../src/ui/tokens.css'
import { createRoot } from 'react-dom/client'
import { useGame } from '../../src/net/store'
import { moments } from './moments'

const root = createRoot(document.getElementById('root')!)
let shown = 0
Object.assign(window, {
  moments: moments.map(({ name, at }) => ({ name, at })),
  show: (name: string) => {
    const moment = moments.find((each) => each.name === name)
    if (!moment) throw new Error(`No moment is called ${name}`)
    useGame.setState({ state: moment.state, mine: moment.mine ?? null, myId: 'me', status: 'open' })
    root.render(<div key={shown++}>{moment.show()}</div>)
  },
})
