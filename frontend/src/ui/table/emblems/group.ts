import type { ReactNode } from 'react'
import type { EmblemName } from './names'

/** Flat shapes in the brand's colours on a field of 440 by 200, with one thing in the middle 200 that can be told at 96 square. No outlines, letters, faces or brands. */
export type EmblemGroup = Partial<Record<EmblemName, ReactNode>>
