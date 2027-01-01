import '@fontsource-variable/albert-sans'
import '@fontsource/krona-one'
import './ui/tokens.css' // before the components, so their own styles win
import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { partOf } from './part'
import { onPrivacyPage } from './privacy/address'
import { onAboutPage } from './reel/address'
import { connect } from './reel/door'
import { tellStyles } from './settings/calm'

// Apart from the game, so that reading it takes no seat and loads no scene.
const PrivacyPage = partOf(() => import('./privacy/PrivacyPage'), 'PrivacyPage', { needed: true }) // all there is on that page
const reading = onPrivacyPage()

tellStyles()
if (!reading && !onAboutPage()) connect()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {reading ? <Suspense><PrivacyPage /></Suspense> : <App />}
  </StrictMode>,
)
