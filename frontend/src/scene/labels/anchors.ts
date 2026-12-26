import { create } from 'zustand'
import type { Vec3 } from '../layout'

export interface LabelText { at: Vec3; title: string; more: string | null; lit: boolean }

/** Labels asked for from inside the canvas and drawn by the page above it. */
export const useLabels = create<Record<string, LabelText>>()(() => ({}))

export function dropLabel(id: string) {
  const { [id]: _, ...rest } = useLabels.getState()
  useLabels.setState(rest, true)
}

/** The page's label elements, for the frame loop to move directly. */
export const labelElements = new Map<string, HTMLElement>()
