/** Bytes on the graphics card for each dot, before the smaller copies. */
const DOT = { squeezed: 1, rgba: 4, rg: 2, one: 1, float: 4 }

/** A picture on the card. `copies` are the smaller ones kept for seeing it from afar, which add a third. */
export const pictureBytes = (width: number, height: number, kind: keyof typeof DOT, copies = true) =>
  Math.round(width * height * DOT[kind] * (copies ? 4 / 3 : 1))

/** What is drawn into, with a depth for each dot unless it has none, and as much again for every sample that its edges are smoothed from. */
export const targetBytes = ({ width, height, samples, depthBuffer }: { width: number; height: number; samples: number; depthBuffer: boolean }) => width * height * DOT.rgba * (1 + samples) * (depthBuffer ? 2 : 1)

type Size = readonly [width: number, height: number]
export interface MapSizes { colour: Size; relief: Size; land: Size; cloud?: Size }

/** What one map takes on the card: colours, slopes, heights and, for the whole world, cloud. */
export function mapBytes({ colour, relief, land, cloud }: MapSizes, squeezed: boolean): number {
  return pictureBytes(...colour, squeezed ? 'squeezed' : 'rgba')
    + pictureBytes(...relief, squeezed ? 'squeezed' : 'rg')
    + pictureBytes(...land, 'float', false)
    + (cloud ? pictureBytes(...cloud, 'one') : 0)
}
