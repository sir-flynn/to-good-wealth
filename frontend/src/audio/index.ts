import { onPrivacyPage } from '../privacy/address'
import { Engine } from './engine'
import { listen } from './listen'

/** The one sound engine. Interface code uses `audio.play` for interface cues; AudioDirector drives the rest. */
export const audio = new Engine()

// From here, as AudioDirector comes later than the first page and would miss a quick press. There is nothing to hear on the privacy page.
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !onPrivacyPage()) listen(audio)
