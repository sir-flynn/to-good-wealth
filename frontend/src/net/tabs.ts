type TabMessage = { type: 'who' } | { type: 'here' | 'taken'; token: string }

const ANSWER_MS = 150

interface Options {
  myToken: () => string | null
  onTaken: () => void
}

/**
 * Lets tabs of one browser tell each other which seats are in use, so a second tab is a second player and a duplicated
 * tab does not fight the first over one seat.
 */
export function createTabs({ myToken, onTaken }: Options) {
  const channel = new BroadcastChannel('tgw-tabs')
  let heard = new Set<string>()

  const post = (message: TabMessage) => channel.postMessage(message)

  channel.onmessage = ({ data }: MessageEvent<TabMessage>) => {
    const mine = myToken()
    if (data.type === 'here') heard.add(data.token)
    else if (data.type === 'who' && mine) post({ type: 'here', token: mine })
    else if (data.type === 'taken' && data.token === mine) onTaken()
  }

  return {
    async tokensInUse() {
      heard = new Set()
      post({ type: 'who' })
      await new Promise((resolve) => setTimeout(resolve, ANSWER_MS))
      return heard
    },
    announce: (token: string) => post({ type: 'taken', token }),
  }
}
