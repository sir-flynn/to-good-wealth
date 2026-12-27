import { useThree } from '@react-three/fiber'
import { useSyncExternalStore } from 'react'
import type { Preset } from './quality'
import { canvasRatio, oversampling } from './resolution'

function onResize(changed: () => void) {
  addEventListener('resize', changed) // moving to another screen or zooming the page also counts as one
  return () => removeEventListener('resize', changed)
}

/** Pixels on the canvas, which fills the window, for each point of the page. */
export const useCanvasRatio = (preset: Preset) =>
  useSyncExternalStore(onResize, () => canvasRatio(preset, innerWidth, innerHeight, devicePixelRatio))

/** Pixels drawn for each one on the canvas, along each side. For use inside the canvas. */
export function useOversampling(preset: Preset): number {
  const { width, height } = useThree((s) => s.size)
  const ratio = useThree((s) => s.viewport.dpr)
  const largest = useThree((s) => s.gl.capabilities.maxTextureSize)
  return oversampling(preset, width, height, ratio, largest)
}
