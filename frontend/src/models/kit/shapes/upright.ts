import { Matrix4 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { prism } from '../../sculpt/prism'
import { Sculptor } from '../../sculpt/Sculptor'

export type ProfilePoint = readonly [x: number, y: number]

/** Extrudes a shape drawn upright, such as a pediment or an arched window, from back to front. */
export function upright(s: Sculptor, outline: readonly ProfilePoint[], from: number, to: number, finish: Finish, matrix = new Matrix4()): void {
  const flat = new Sculptor()
  prism(flat, outline.map(([x, y]) => [x, -y]), from, to, finish)
  s.append(flat, matrix.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2)))
}

/** A round-headed opening standing on y, as tall as `height` at the crown. */
export function arch(x: number, y: number, width: number, height: number, segments: number): ProfilePoint[] {
  const r = width / 2
  const curve = Array.from({ length: segments + 1 }, (_, i): ProfilePoint => {
    const a = (i / segments) * Math.PI
    return [x + Math.cos(a) * r, y + height - r + Math.sin(a) * r]
  })
  return [[x - r, y], [x + r, y], ...curve]
}

/** An upright ellipse, for dials, plaques and shields. */
export function oval(y: number, rx: number, ry: number, segments: number): ProfilePoint[] {
  return Array.from({ length: segments }, (_, i): ProfilePoint => {
    const a = (i / segments) * Math.PI * 2
    return [Math.cos(a) * rx, y + Math.sin(a) * ry]
  })
}
