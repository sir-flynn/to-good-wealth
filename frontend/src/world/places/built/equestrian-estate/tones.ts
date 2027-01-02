import { Color } from 'three'

/** The same colour lighter or darker. */
export const shade = (hex: string, by: number) => `#${new Color(hex).multiplyScalar(by).getHexString()}`
