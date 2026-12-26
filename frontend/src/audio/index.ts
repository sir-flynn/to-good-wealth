import { Engine } from './engine'

/** The one sound engine. Interface code uses `audio.play` for interface cues; AudioDirector drives the rest. */
export const audio = new Engine()
