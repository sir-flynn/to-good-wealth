import '@fontsource-variable/albert-sans'
import '@fontsource/krona-one'
import './ui/tokens.css' // before the components, so their own styles win
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { mendMissingParts } from './newRelease'
import { onPrivacyPage } from './privacy/address'
import { onAboutPage } from './reel/address'
import { connect } from './reel/door'
import { tellStyles } from './settings/calm'

// Apart from the game, so that reading it takes no seat and loads no scene.
const PrivacyPage = lazy(() => import('./privacy/PrivacyPage').then((module) => ({ default: module.PrivacyPage })))
const reading = onPrivacyPage()

mendMissingParts()
tellStyles()
if (!reading && !onAboutPage()) connect()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {reading ? <Suspense><PrivacyPage /></Suspense> : <App />}
  </StrictMode>,
)
