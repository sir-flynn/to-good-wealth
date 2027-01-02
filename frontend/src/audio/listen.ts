import type { Engine } from './engine'

const PRESSES = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'] as const

/**
 * Turns sound on at the first tap or key press, and off again whenever the tab is out of sight. It must listen before the first button can be
 * pressed: a press that nobody heard leaves the game silent until the next one.
 */
export function listen(audio: Pick<Engine, 'unlock' | 'sleep' | 'wake'>) {
  for (const press of PRESSES) window.addEventListener(press, () => audio.unlock(), { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => (document.hidden ? audio.sleep() : audio.wake()))
}
